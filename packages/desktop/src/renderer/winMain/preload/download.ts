import type { ClientCall, ExposeFunctions, MainCall } from '.'

// 暴露给后端的方法
export const createExposeDownload = (client: ClientCall) => {
  return {
    async downloadAction(event, action) {
      return client.downloadAction(action)
    },
  } satisfies Partial<ExposeFunctions>
}

// 暴露给前端的方法
export const createClientDownload = (main: MainCall) => {
  return {
    async getDownloadList() {
      return main.getDownloadList()
    },
    async downloadAction(action) {
      return main.downloadAction(action)
    },
  } satisfies Partial<AnyListen.IPC.ServerIPC>
}
