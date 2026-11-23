import _Event, { type EventType } from '@any-listen/nodejs/Event'

export class Event extends _Event {
  emitEvent<K extends keyof EventMethods>(eventName: K, ...args: unknown[]) {
    this.emit(eventName, ...args)
  }

  /**
   * 添加下载任务
   */
  download_list_added(items: AnyListen.Download.ListItem[]) {
    this.emit('download_list_added', items)
  }

  /**
   * 下载任务信息更新（进度、状态等）
   */
  download_task_updated(items: AnyListen.Download.ListItem[]) {
    this.emit('download_task_updated', items)
  }

  /**
   * 移除下载任务
   */
  download_task_removed(ids: string[]) {
    this.emit('download_task_removed', ids)
  }

  /**
   * 清空下载列表
   */
  download_list_cleared() {
    this.emit('download_list_cleared')
  }
}

type EventMethods = Omit<Event, keyof _Event | 'emitEvent'>

export const downloadEvent = new Event() as EventType<Event>
