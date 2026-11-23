import { onRelease } from '@/modules/app/shared'
import { onPlayerCreated } from '@/modules/player/shared'
import { createUnsubscriptionSet } from '@/shared'

import { getDownloadList, initInfo, registerRemoteActions } from './store/actions'

const unregistered = createUnsubscriptionSet()

export const initDownload = () => {
  onRelease(unregistered.clear.bind(unregistered))
  onPlayerCreated(() => {
    unregistered.register((subscriptions) => {
      subscriptions.add(registerRemoteActions())
    })

    void getDownloadList().then(initInfo)
  })
}
