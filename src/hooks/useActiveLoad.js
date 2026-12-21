import { useLiveQuery } from 'dexie-react-hooks'
import { listActiveLoads } from '../repositories/loadsRepository'

export default function useActiveLoad() {
  const loads = useLiveQuery(() => listActiveLoads(), [])

  return {
    activeLoad: loads?.[0] ?? null,
    activeLoads: loads ?? [],
    loading: loads === undefined
  }
}
