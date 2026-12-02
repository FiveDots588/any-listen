import fs from 'node:fs'
import path from 'node:path'

import { buildMusicName, getFileType } from '@any-listen/common/tools'
import { checkAndCreateDir, removeFile } from '@any-listen/nodejs'
import { createDownload, type DownloaderType } from '@any-listen/nodejs/download'

import { logger, t } from '../../common'
import type { DBSeriveTypes } from '../worker/utils'

import { downloadEvent } from './event'

export interface InitDownloadOptions {
  dbService: DBSeriveTypes
  /** 获取下载保存目录 */
  getSavePath: () => string
  /** 获取文件命名方式 */
  getFileName: () => AnyListen.AppSetting['download.fileName']
  /** 获取默认下载音质 */
  getDefaultQuality: () => AnyListen.Music.Quality
  /** 获取最大并发下载数 */
  getConcurrency: () => number
  /** 获取网络代理 */
  getProxy: () => { host: string; port: number } | undefined
  /** 将扩展返回的虚拟代理地址转换为可直接请求的真实地址 */
  resolveUrl?: (url: string) => string
  /** 解析歌曲下载地址 */
  getMusicUrl: (options: {
    musicInfo: AnyListen.Music.MusicInfoOnline
    quality: string
    isRefresh?: boolean
  }) => Promise<{ url: string; quality: string }>
}

interface TaskState {
  item: AnyListen.Download.ListItem
  downloader: DownloaderType | null
  /** 重试时是否强制刷新地址 */
  refreshUrl: boolean
  /** 是否已自动刷新过地址（用于缓存地址失效时的兜底重试） */
  autoRefreshed: boolean
  /** 是否已从列表移除 */
  isRemoved: boolean
}

let opt: InitDownloadOptions
let tasks: TaskState[] = []
let isInited = false
let persistTimer: NodeJS.Timeout | null = null

const defaultConcurrency = 3

const sanitizeFileName = (name: string) => {
  return name
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/[\s.]+$/, '')
    .trim()
}

const getAvailableFilePath = async (savePath: string, baseName: string, ext: string) => {
  let fileName = `${baseName}.${ext}`
  let num = 1
  while (true) {
    const filePath = path.join(savePath, fileName)
    try {
      await fs.promises.access(filePath)
      fileName = `${baseName} (${num++}).${ext}`
    } catch {
      return filePath
    }
  }
}

const setStatus = (
  item: AnyListen.Download.ListItem,
  status: AnyListen.Download.DownloadTaskStatus,
  statusText: string
) => {
  item.status = status
  item.statusText = statusText
}

const persistTasks = (list: AnyListen.Download.ListItem[]) => {
  if (!list.length) return
  void opt.dbService.downloadInfoUpdate(list).catch((err: Error) => {
    logger.error(err)
  })
}

const startPersistTimer = () => {
  if (persistTimer) return
  persistTimer = setInterval(() => {
    const list = tasks.filter((task) => task.item.status === 'run' || task.item.status === 'waiting').map((task) => task.item)
    persistTasks(list)
  }, 5000)
}

const next = () => {
  const runningNum = tasks.filter((task) => task.item.status === 'run').length
  const concurrency = Math.max(1, opt.getConcurrency() || defaultConcurrency)
  let slots = concurrency - runningNum
  if (slots <= 0) return
  for (const task of tasks) {
    if (slots <= 0) break
    if (task.item.status !== 'waiting') continue
    slots--
    void startTask(task)
  }
}

const startTask = async (task: TaskState) => {
  const { item } = task
  setStatus(item, 'run', t('download_status_getting_url'))
  downloadEvent.download_task_updated([item])

  try {
    const info = await opt.getMusicUrl({
      musicInfo: item.metadata.musicInfo,
      quality: item.metadata.quality,
      isRefresh: task.refreshUrl,
    })
    task.refreshUrl = false
    if (task.isRemoved) return
    const url = opt.resolveUrl ? opt.resolveUrl(info.url) : info.url
    if (!url) throw new Error(t('download_error_no_music_url'))
    item.metadata.url = url
    item.metadata.quality = info.quality
    item.metadata.ext = getFileType(info.quality)

    const savePath = opt.getSavePath()
    if (!savePath) throw new Error(t('download_error_no_save_path'))
    await checkAndCreateDir(savePath)

    let filePath = item.metadata.filePath
    if (!filePath) {
      const baseName = sanitizeFileName(
        buildMusicName(opt.getFileName(), item.metadata.musicInfo.name, item.metadata.musicInfo.singer)
      )
      filePath = await getAvailableFilePath(savePath, baseName || 'music', item.metadata.ext)
    }
    item.metadata.fileName = path.basename(filePath)
    item.metadata.filePath = filePath

    if (item.status !== 'run') return

    setStatus(item, 'run', t('download_status_downloading'))
    downloadEvent.download_task_updated([item])

    const downloader = createDownload({
      url,
      path: `${filePath}.part`,
      forceResume: true,
      proxy: opt.getProxy(),
      onProgress(progress) {
        if (task.isRemoved) return
        item.progress = progress.progress
        item.downloaded = progress.downloaded
        item.total = progress.total
        item.speed = progress.speed
        item.writeQueue = progress.writeQueue
        downloadEvent.download_task_updated([item])
      },
      onCompleted() {
        void handleCompleted(task)
      },
      onError(error) {
        handleTaskError(task, error)
      },
      onFail(response) {
        handleTaskError(
          task,
          new Error(`request failed: ${response.statusCode ?? ''} ${response.statusMessage ?? ''}`.trim())
        )
      },
    })
    task.downloader = downloader
    startPersistTimer()
  } catch (error) {
    handleTaskError(task, error as Error)
  }
}

const handleCompleted = async (task: TaskState) => {
  const { item } = task
  if (task.isRemoved || item.status !== 'run') return
  task.downloader = null
  try {
    const partPath = `${item.metadata.filePath}.part`
    await removeFile(item.metadata.filePath).catch(() => {})
    await fs.promises.rename(partPath, item.metadata.filePath)
  } catch (error) {
    handleTaskError(task, error as Error)
    return
  }
  item.isCompleted = true
  item.progress = 100
  item.speed = ''
  item.writeQueue = 0
  item.downloaded = item.total || item.downloaded
  setStatus(item, 'completed', t('download_status_completed'))
  persistTasks([item])
  downloadEvent.download_task_updated([item])
  next()
}

const handleTaskError = (task: TaskState, error: Error, canAutoRefresh = true) => {
  const { item } = task
  if (task.isRemoved) return
  // 仅处理运行中的任务，避免同一任务的重复错误回调覆盖已恢复的状态
  if (item.status !== 'run') return
  logger.error(error)
  task.downloader = null
  if (canAutoRefresh && !task.autoRefreshed && item.downloaded === 0) {
    // 地址可能已失效（例如本地代理缓存地址在重启后不可用），自动刷新地址后重试一次
    task.autoRefreshed = true
    task.refreshUrl = true
    setStatus(item, 'waiting', t('download_status_waiting'))
    downloadEvent.download_task_updated([item])
    next()
    return
  }
  item.speed = ''
  setStatus(item, 'error', error.message || t('download_status_error'))
  persistTasks([item])
  downloadEvent.download_task_updated([item])
  next()
}

const stopTask = async (task: TaskState) => {
  const downloader = task.downloader
  task.downloader = null
  if (!downloader) return
  await downloader.stop().catch(() => {})
}

/**
 * 初始化下载模块
 */
export const initDownload = async (options: InitDownloadOptions) => {
  if (isInited) return
  isInited = true
  opt = options

  const list = await options.dbService.getDownloadList()
  tasks = list.map((item) => {
    if (item.isCompleted) {
      item.progress = 100
      item.speed = ''
      item.writeQueue = 0
      setStatus(item, 'completed', t('download_status_completed'))
    } else if (item.status !== 'pause' && item.status !== 'error') {
      setStatus(item, 'waiting', t('download_status_waiting'))
    }
    return { item, downloader: null, refreshUrl: false, autoRefreshed: false, isRemoved: false }
  })
  next()
}

/**
 * 获取下载列表
 */
export const getDownloadList = (): AnyListen.Download.ListItem[] => {
  return tasks.map((task) => task.item)
}

/**
 * 添加下载任务
 */
export const addDownloadTasks = async (musicInfos: AnyListen.Music.MusicInfoOnline[], quality?: string) => {
  const savePath = opt.getSavePath()
  if (!savePath) throw new Error(t('download_error_no_save_path'))
  await checkAndCreateDir(savePath)

  const targetQuality = quality ?? opt.getDefaultQuality()
  const existIds = new Set(tasks.map((task) => task.item.id))
  const addedItems: AnyListen.Download.ListItem[] = []
  for (const musicInfo of musicInfos) {
    if (existIds.has(musicInfo.id)) continue
    existIds.add(musicInfo.id)
    addedItems.push({
      id: musicInfo.id,
      isCompleted: false,
      status: 'waiting',
      statusText: t('download_status_waiting'),
      downloaded: 0,
      total: 0,
      writeQueue: 0,
      progress: 0,
      speed: '',
      metadata: {
        musicInfo,
        url: null,
        quality: targetQuality,
        ext: 'mp3',
        fileName: '',
        filePath: '',
      },
    })
  }
  if (!addedItems.length) return

  await opt.dbService.downloadInfoSave(addedItems, 'bottom')
  tasks.push(
    ...addedItems.map((item) => ({ item, downloader: null, refreshUrl: false, autoRefreshed: false, isRemoved: false }))
  )
  downloadEvent.download_list_added(addedItems)
  next()
}

const getTargetTasks = (ids: string[]) => {
  const idSet = new Set(ids)
  return tasks.filter((task) => idSet.has(task.item.id))
}

/**
 * 暂停下载任务
 */
export const pauseDownloadTasks = async (ids: string[]) => {
  const targetTasks = getTargetTasks(ids)
  await Promise.all(
    targetTasks.map(async (task) => {
      if (task.item.status !== 'run' && task.item.status !== 'waiting') return
      setStatus(task.item, 'pause', t('download_status_paused'))
      task.item.speed = ''
      await stopTask(task)
    })
  )
  const updated = targetTasks.map((task) => task.item)
  persistTasks(updated)
  downloadEvent.download_task_updated(updated)
  next()
}

/**
 * 继续下载任务
 */
export const resumeDownloadTasks = (ids: string[]) => {
  const updated: AnyListen.Download.ListItem[] = []
  for (const task of getTargetTasks(ids)) {
    if (task.item.status !== 'pause') continue
    setStatus(task.item, 'waiting', t('download_status_waiting'))
    updated.push(task.item)
  }
  if (updated.length) {
    persistTasks(updated)
    downloadEvent.download_task_updated(updated)
  }
  next()
}

/**
 * 重试下载任务
 */
export const retryDownloadTasks = (ids: string[]) => {
  const updated: AnyListen.Download.ListItem[] = []
  for (const task of getTargetTasks(ids)) {
    if (task.item.status !== 'error' && task.item.status !== 'pause') continue
    task.refreshUrl = true
    setStatus(task.item, 'waiting', t('download_status_waiting'))
    updated.push(task.item)
  }
  if (updated.length) {
    persistTasks(updated)
    downloadEvent.download_task_updated(updated)
  }
  next()
}

/**
 * 移除下载任务
 */
export const removeDownloadTasks = async (ids: string[]) => {
  const targetTasks = getTargetTasks(ids)
  if (!targetTasks.length) return
  const idSet = new Set(targetTasks.map((task) => task.item.id))
  tasks = tasks.filter((task) => !idSet.has(task.item.id))
  await Promise.all(
    targetTasks.map(async (task) => {
      task.isRemoved = true
      await stopTask(task)
      if (task.item.metadata.filePath && !task.item.isCompleted) {
        await removeFile(`${task.item.metadata.filePath}.part`).catch(() => {})
      }
    })
  )
  await opt.dbService.downloadInfoRemove(ids)
  downloadEvent.download_task_removed(ids)
  next()
}

/**
 * 清空下载列表
 */
export const clearDownloadList = async () => {
  const targetTasks = tasks
  tasks = []
  await Promise.all(
    targetTasks.map(async (task) => {
      task.isRemoved = true
      await stopTask(task)
      if (task.item.metadata.filePath && !task.item.isCompleted) {
        await removeFile(`${task.item.metadata.filePath}.part`).catch(() => {})
      }
    })
  )
  await opt.dbService.downloadInfoClear()
  downloadEvent.download_list_cleared()
}

/**
 * 处理下载操作
 */
export const sendDownloadAction = async (action: AnyListen.IPCDownload.ActionList) => {
  switch (action.action) {
    case 'download_music_add':
      await addDownloadTasks(action.data.list, action.data.quality)
      break
    case 'task_start':
      resumeDownloadTasks(action.data)
      break
    case 'task_pause':
      await pauseDownloadTasks(action.data)
      break
    case 'task_retry':
      retryDownloadTasks(action.data)
      break
    case 'task_remove':
      await removeDownloadTasks(action.data)
      break
    case 'list_clear':
      await clearDownloadList()
      break
  }
}

/**
 * 监听下载事件
 */
export const onDownloadAction = (
  handler: (action: AnyListen.IPCDownload.ClientActionList) => void | Promise<void>
): (() => void) => {
  const listAdded = async (items: AnyListen.Download.ListItem[]) => {
    return handler({ action: 'list_added', data: items })
  }
  const taskUpdated = async (items: AnyListen.Download.ListItem[]) => {
    return handler({ action: 'task_updated', data: items })
  }
  const taskRemoved = async (ids: string[]) => {
    return handler({ action: 'task_removed', data: ids })
  }
  const listCleared = async () => {
    return handler({ action: 'list_cleared' })
  }
  downloadEvent.on('download_list_added', listAdded)
  downloadEvent.on('download_task_updated', taskUpdated)
  downloadEvent.on('download_task_removed', taskRemoved)
  downloadEvent.on('download_list_cleared', listCleared)
  return () => {
    downloadEvent.off('download_list_added', listAdded)
    downloadEvent.off('download_task_updated', taskUpdated)
    downloadEvent.off('download_task_removed', taskRemoved)
    downloadEvent.off('download_list_cleared', listCleared)
  }
}

export { downloadEvent }
