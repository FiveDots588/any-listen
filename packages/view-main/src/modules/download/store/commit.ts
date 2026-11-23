import { downloadListEvent } from './event'
import { downloadListState } from './state'

const mergeItem = (item: AnyListen.Download.ListItem) => {
  const index = downloadListState.list.findIndex((info) => info.id === item.id)
  if (index < 0) downloadListState.list.push(item)
  else downloadListState.list[index] = item
}

export const initInfo = (list: AnyListen.Download.ListItem[]) => {
  downloadListState.list = list
  downloadListEvent.updated()
}

export const addItems = (items: AnyListen.Download.ListItem[]) => {
  for (const item of items) mergeItem(item)
  downloadListState.list = [...downloadListState.list]
  downloadListEvent.updated()
}

export const updateItems = (items: AnyListen.Download.ListItem[]) => {
  for (const item of items) mergeItem(item)
  downloadListState.list = [...downloadListState.list]
  downloadListEvent.updated()
}

export const removeItems = (ids: string[]) => {
  const idSet = new Set(ids)
  downloadListState.list = downloadListState.list.filter((item) => !idSet.has(item.id))
  downloadListEvent.updated()
}

export const clearList = () => {
  downloadListState.list = []
  downloadListEvent.updated()
}
