import { getDownloadList, onDownloadAction, sendDownloadAction } from '@any-listen/app/modules/download'

import { broadcast } from '@/modules/ipc/websocket'

import type { ExposeServerFunctions, ExposeClientFunctions } from '.'

// 暴露给前端的方法
export const createExposeDownload = () => {
  return {
    async getDownloadList() {
      return getDownloadList()
    },
    async downloadAction(event, action) {
      return sendDownloadAction(action)
    },
  } satisfies Partial<ExposeClientFunctions>
}

// 暴露给后端的方法
export const createServerDownload = () => {
  const actions = {
    async downloadAction(action) {
      broadcast((socket) => {
        if (socket.winType != 'main' || !socket.isInited) return
        void socket.remoteQueueDownload.downloadAction(action)
      })
    },
  } satisfies Partial<ExposeServerFunctions>

  // eslint-disable-next-line @typescript-eslint/unbound-method
  onDownloadAction(actions.downloadAction)

  return actions
}
