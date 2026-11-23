import os from 'node:os'
import path from 'node:path'

import { initDownload as initDownloadModule } from '@any-listen/app/modules/download'
import { proxyServerState } from '@any-listen/app/modules/proxyServer'
import { buildRealPublicPath } from '@any-listen/common/tools'

import { appState } from '@/app'
import { getMusicUrl } from '@/modules/music'
import { workers } from '@/worker'

export const initDownload = async () => {
  await initDownloadModule({
    dbService: workers.dbService,
    getSavePath() {
      return appState.appSetting['download.savePath'] || path.join(os.homedir(), 'Downloads')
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
      return buildRealPublicPath(url, proxyServerState.proxyHost)
    },
    async getMusicUrl({ musicInfo, quality, isRefresh }) {
      const info = await getMusicUrl({ musicInfo, quality, isRefresh })
      return { url: info.url, quality: info.quality }
    },
  })
}
