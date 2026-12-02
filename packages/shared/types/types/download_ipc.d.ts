declare namespace AnyListen {
  namespace IPCDownload {
    type ActionList =
      | IPCAction<'download_music_add', { list: Music.MusicInfoOnline[]; quality?: string }>
      | IPCAction<'task_start', string[]>
      | IPCAction<'task_pause', string[]>
      | IPCAction<'task_retry', string[]>
      | IPCAction<'task_remove', string[]>
      | IPCAction<'list_clear'>

    type ClientActionList =
      | IPCAction<'list_added', Download.ListItem[]>
      | IPCAction<'task_updated', Download.ListItem[]>
      | IPCAction<'task_removed', string[]>
      | IPCAction<'list_cleared'>

    type ServerActions = WarpPromiseRecord<{
      getDownloadList: () => Download.ListItem[]
      downloadAction: (action: ActionList) => void
    }>
    type ServerIPCActions<Socket = undefined> = IPC.WarpIPCHandlerActions<Socket, ServerActions>

    type ClientActions = WarpPromiseRecord<{
      downloadAction: (action: ClientActionList) => void
    }>
    type ClientIPCActions<Socket = undefined> = IPC.WarpIPCHandlerActions<Socket, ClientActions>
  }
}
