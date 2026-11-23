import { ipc } from '../ipc'

export const getDownloadList: AnyListen.IPC.ServerIPC['getDownloadList'] = async () => {
  return ipc.getDownloadList()
}

export const sendAction: AnyListen.IPC.ServerIPC['downloadAction'] = async (action) => {
  return ipc.downloadAction(action)
}
