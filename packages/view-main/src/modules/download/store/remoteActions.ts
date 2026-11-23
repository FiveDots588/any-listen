import { getDownloadList, sendAction } from '@/shared/ipc/download'
import { downloadActionEvent } from '@/shared/ipc/download/event'

import * as commit from './commit'

export { getDownloadList }

export const downloadMusic = async (list: AnyListen.Music.MusicInfoOnline[], quality?: string) => {
  await sendAction({ action: 'download_music_add', data: { list, quality } })
}

export const startTasks = async (ids: string[]) => {
  await sendAction({ action: 'task_start', data: ids })
}

export const pauseTasks = async (ids: string[]) => {
  await sendAction({ action: 'task_pause', data: ids })
}

export const retryTasks = async (ids: string[]) => {
  await sendAction({ action: 'task_retry', data: ids })
}

export const removeTasks = async (ids: string[]) => {
  await sendAction({ action: 'task_remove', data: ids })
}

export const clearList = async () => {
  await sendAction({ action: 'list_clear' })
}

export const registerRemoteActions = () => {
  return downloadActionEvent.on((action): void => {
    switch (action.action) {
      case 'list_added':
        commit.addItems(action.data)
        break
      case 'task_updated':
        commit.updateItems(action.data)
        break
      case 'task_removed':
        commit.removeItems(action.data)
        break
      case 'list_cleared':
        commit.clearList()
        break
      // eslint-disable-next-line @typescript-eslint/switch-exhaustiveness-check
      default:
        console.warn('unknown action:', action)
        // eslint-disable-next-line no-case-declarations, @typescript-eslint/no-unused-vars
        let unknownAction: never = action
    }
  })
}
