import path from 'node:path'

import { initDownload as initDownloadModule } from '@any-listen/app/modules/download'
import { buildRealPublicPath, VIRTUAL_PROTOCOL } from '@any-listen/common/tools'

import { appState } from '@/app/app'
import { workers } from '@/app/worker'

import { getMusicUrl } from '../music'

export const initDownload = async () => {
  await initDownloadModule({
    dbService: workers.dbService,
    getSavePath() {
      return appState.appSetting['download.savePath'] || path.join(appState.dataPath, 'download')
    },
    getFileName: () => appState.appSetting['download.fileName'],
    getDefaultQuality: () => appState.appSetting['player.playQuality'],
    getConcurrency: () => appState.appSetting['download.concurrency'],
    getProxy() {
      const { host, port } = appState.proxy
      if (!host || !port) return undefined
      const targetPort = parseInt(port)
      if (!targetPort) return undefined
      return { host, port: targetPort }
    },
    resolveUrl(url) {
      if (!url.startsWith(VIRTUAL_PROTOCOL)) return url
      return buildRealPublicPath(url, `http://127.0.0.1:${global.anylisten.config.port}`)
    },
    async getMusicUrl({ musicInfo, quality, isRefresh }) {
      const info = await getMusicUrl({ musicInfo, quality, isRefresh })
      return { url: info.url, quality: info.quality }
    },
  })
}
