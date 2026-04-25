import { AlgorandClient, Config } from '@algorandfoundation/algokit-utils'
import { useWallet } from '@txnlab/use-wallet-react'
import { useMemo } from 'react'
import { EmergencySystemClient } from '../clients/EmergencySystemClient'
import { getAlgodConfigFromViteEnvironment, getIndexerConfigFromViteEnvironment } from '../utils/network/getAlgoClientConfigs'

Config.configure({ populateAppCallResources: true })

type UseEmergencySystemResult = {
  client: EmergencySystemClient | null
  appId: bigint | null
  error: string | null
  isReady: boolean
}

function getConfiguredAppId(): bigint | null {
  const appId = import.meta.env.VITE_EMERGENCY_APP_ID
  if (!appId) return null

  const parsed = Number.parseInt(appId, 10)
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return null
  }

  return BigInt(parsed)
}

export const useEmergencySystem = (): UseEmergencySystemResult => {
  const { activeAddress, transactionSigner } = useWallet()

  const appId = useMemo(() => getConfiguredAppId(), [])

  const client = useMemo(() => {
    if (!appId) return null

    const algodConfig = getAlgodConfigFromViteEnvironment()
    const indexerConfig = getIndexerConfigFromViteEnvironment()

    const algorand = AlgorandClient.fromConfig({
      algodConfig,
      indexerConfig,
    })

    if (activeAddress && transactionSigner) {
      algorand.setSigner(activeAddress, transactionSigner)
    }

    return new EmergencySystemClient({
      algorand,
      appId,
      defaultSender: activeAddress ?? undefined,
      defaultSigner: transactionSigner ?? undefined,
    })
  }, [activeAddress, transactionSigner, appId])

  if (!appId) {
    return {
      client: null,
      appId: null,
      error: 'VITE_EMERGENCY_APP_ID is missing or invalid. Deploy your app and set this value in frontend .env.',
      isReady: false,
    }
  }

  return {
    client,
    appId,
    error: null,
    isReady: Boolean(client),
  }
}
