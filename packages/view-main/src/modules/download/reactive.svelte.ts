import { downloadListEvent } from './store/event'
import { downloadListState } from './store/state'

export const useDownloadList = () => {
  let list = $state.raw<AnyListen.Download.ListItem[]>(downloadListState.list)

  $effect(() => {
    const handleUpdate = () => {
      list = downloadListState.list
    }
    handleUpdate()
    downloadListEvent.on('updated', handleUpdate)

    return function stop() {
      downloadListEvent.off('updated', handleUpdate)
    }
  })

  return {
    get val() {
      return list
    },
  }
}
