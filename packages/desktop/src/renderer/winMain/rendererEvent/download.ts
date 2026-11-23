import { getDownloadList, sendDownloadAction } from '@any-listen/app/modules/download'

import type { ExposeFunctions } from '.'

// 暴露给前端的方法
export const createExposeDownload = () => {
  return {
    async getDownloadList() {
      return getDownloadList()
    },
    async downloadAction(event, action) {
      return sendDownloadAction(action)
    },
  } satisfies Partial<ExposeFunctions>
}
