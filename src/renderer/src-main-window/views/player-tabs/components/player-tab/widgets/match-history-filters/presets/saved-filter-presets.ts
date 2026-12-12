import {
  CombinatorArg,
  CombinatorNode,
  collectSubtreeNodeIds,
  isNodeArg,
  isParamArg
} from '../combinator-nodes'
import {
  MatchHistoryFilterState,
  ROOT_ID,
  STATE_VERSION,
  SimpleSummonerResult,
  hasPredicate
} from '../filter-state'

export const SAVED_ADVANCED_FILTER_PRESETS_KEY = 'savedAdvancedFilterPresets'
export const SAVED_ADVANCED_FILTER_PRESET_VERSION = 1
export const SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT = 50
export const SAVED_ADVANCED_FILTER_PRESET_NAME_MAX_LENGTH = 40
export const CURRENT_TAB_PLAYER_PLACEHOLDER = '__akari_current_tab_player__'

const DYNAMIC_PLAYER_COMBINATOR_TYPES = new Set(['player', 'allies', 'enemies'])
const SUMMONER_PARAM_COMBINATOR_TYPES = new Set(['player', 'allies', 'enemies', 'hasPlayer'])

export type SavedAdvancedFilterPreset = {
  version: typeof SAVED_ADVANCED_FILTER_PRESET_VERSION
  id: string
  name: string
  state: MatchHistoryFilterState
  createdAt: number
  updatedAt: number
}

export type SerializeFilterPresetOptions = {
  currentPuuid?: string
  bindCurrentTabPlayer?: boolean
}

export type MaterializeFilterPresetOptions = {
  currentPuuid: string
  cachedSummoners?: Record<string, SimpleSummonerResult>
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function clonePlainValue<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function getReachableNodeIds(state: MatchHistoryFilterState): string[] {
  const ids = collectSubtreeNodeIds(state.rootId, state.nodeMap)
  const reachable: string[] = []

  for (const id of ids) {
    if (typeof id === 'string' && state.nodeMap[id]) {
      reachable.push(id)
    }
  }

  return reachable
}

function isValidSimpleSummonerResult(value: unknown): value is SimpleSummonerResult {
  if (!isPlainRecord(value)) {
    return false
  }

  return (
    typeof value.puuid === 'string' &&
    value.puuid.length > 0 &&
    typeof value.profileIconId === 'number' &&
    typeof value.gameName === 'string' &&
    typeof value.tagLine === 'string'
  )
}

function isValidCombinatorArg(value: unknown): value is CombinatorArg {
  if (!isPlainRecord(value)) {
    return false
  }

  if (value.kind === 'node') {
    return value.value === null || typeof value.value === 'string'
  }

  if (value.kind === 'param') {
    return 'value' in value
  }

  return false
}

function isValidCombinatorNode(value: unknown): value is CombinatorNode {
  if (!isPlainRecord(value)) {
    return false
  }

  return (
    typeof value.id === 'string' &&
    value.id.length > 0 &&
    typeof value.type === 'string' &&
    value.type.length > 0 &&
    Array.isArray(value.args) &&
    value.args.every(isValidCombinatorArg) &&
    (value.parentId === null || typeof value.parentId === 'string')
  )
}

export function normalizePresetName(name: string): string {
  return name.trim().slice(0, SAVED_ADVANCED_FILTER_PRESET_NAME_MAX_LENGTH)
}

export function isValidFilterState(value: unknown): value is MatchHistoryFilterState {
  if (!isPlainRecord(value)) {
    return false
  }

  if (value.version !== STATE_VERSION || value.rootId !== ROOT_ID) {
    return false
  }

  if (!isPlainRecord(value.nodeMap) || !isPlainRecord(value.cachedSummoners)) {
    return false
  }

  const rootNode = value.nodeMap[ROOT_ID]

  if (!isValidCombinatorNode(rootNode) || rootNode.type !== 'game' || rootNode.args.length === 0) {
    return false
  }

  const rootArg = rootNode.args[0]

  if (!isNodeArg(rootArg)) {
    return false
  }

  if (rootArg.value !== null && !value.nodeMap[rootArg.value]) {
    return false
  }

  for (const [key, node] of Object.entries(value.nodeMap)) {
    if (!isValidCombinatorNode(node) || node.id !== key) {
      return false
    }

    for (const arg of node.args) {
      if (isNodeArg(arg) && arg.value !== null && !value.nodeMap[arg.value]) {
        return false
      }
    }
  }

  for (const [puuid, summoner] of Object.entries(value.cachedSummoners)) {
    if (!isValidSimpleSummonerResult(summoner) || summoner.puuid !== puuid) {
      return false
    }
  }

  return true
}

export function hasCurrentTabPlayerReference(
  state: MatchHistoryFilterState,
  currentPuuid: string
): boolean {
  if (!currentPuuid) {
    return false
  }

  const reachableIds = getReachableNodeIds(state)

  for (const id of reachableIds) {
    const node = state.nodeMap[id]

    if (!DYNAMIC_PLAYER_COMBINATOR_TYPES.has(node.type)) {
      continue
    }

    const firstArg = node.args[0]

    if (firstArg && isParamArg(firstArg) && firstArg.value === currentPuuid) {
      return true
    }
  }

  return false
}

export function hasDynamicCurrentTabPlayerPlaceholder(state: MatchHistoryFilterState): boolean {
  const reachableIds = getReachableNodeIds(state)

  for (const id of reachableIds) {
    const node = state.nodeMap[id]

    if (!DYNAMIC_PLAYER_COMBINATOR_TYPES.has(node.type)) {
      continue
    }

    const firstArg = node.args[0]

    if (firstArg && isParamArg(firstArg) && firstArg.value === CURRENT_TAB_PLAYER_PLACEHOLDER) {
      return true
    }
  }

  return false
}

export function serializeFilterStateForPreset(
  state: MatchHistoryFilterState,
  options: SerializeFilterPresetOptions = {}
): MatchHistoryFilterState {
  const { currentPuuid, bindCurrentTabPlayer = false } = options
  const reachableIds = getReachableNodeIds(state)
  const nextNodeMap: Record<string, CombinatorNode> = {}
  const referencedSummonerPuuids = new Set<string>()

  for (const id of reachableIds) {
    const clonedNode = clonePlainValue(state.nodeMap[id])

    if (DYNAMIC_PLAYER_COMBINATOR_TYPES.has(clonedNode.type)) {
      const firstArg = clonedNode.args[0]

      if (
        bindCurrentTabPlayer &&
        currentPuuid &&
        firstArg &&
        isParamArg(firstArg) &&
        firstArg.value === currentPuuid
      ) {
        firstArg.value = CURRENT_TAB_PLAYER_PLACEHOLDER
      }
    }

    if (SUMMONER_PARAM_COMBINATOR_TYPES.has(clonedNode.type)) {
      const firstArg = clonedNode.args[0]

      if (
        firstArg &&
        isParamArg(firstArg) &&
        typeof firstArg.value === 'string' &&
        firstArg.value.length > 0 &&
        firstArg.value !== CURRENT_TAB_PLAYER_PLACEHOLDER
      ) {
        referencedSummonerPuuids.add(firstArg.value)
      }
    }

    nextNodeMap[id] = clonedNode
  }

  const nextCachedSummoners: Record<string, SimpleSummonerResult> = {}

  for (const puuid of referencedSummonerPuuids) {
    const summoner = state.cachedSummoners[puuid]

    if (summoner) {
      nextCachedSummoners[puuid] = clonePlainValue(summoner)
    }
  }

  return {
    version: STATE_VERSION,
    rootId: ROOT_ID,
    nodeMap: nextNodeMap,
    cachedSummoners: nextCachedSummoners
  }
}

export function materializePresetFilterState(
  presetState: MatchHistoryFilterState,
  options: MaterializeFilterPresetOptions
): MatchHistoryFilterState {
  const { currentPuuid, cachedSummoners = {} } = options
  const clonedState = clonePlainValue(presetState)
  const reachableIds = getReachableNodeIds(clonedState)
  const nextNodeMap: Record<string, CombinatorNode> = {}

  for (const id of reachableIds) {
    const node = clonedState.nodeMap[id]

    if (DYNAMIC_PLAYER_COMBINATOR_TYPES.has(node.type)) {
      const firstArg = node.args[0]

      if (firstArg && isParamArg(firstArg) && firstArg.value === CURRENT_TAB_PLAYER_PLACEHOLDER) {
        firstArg.value = currentPuuid || null
      }
    }

    nextNodeMap[id] = node
  }

  return {
    version: STATE_VERSION,
    rootId: ROOT_ID,
    nodeMap: nextNodeMap,
    cachedSummoners: {
      ...clonedState.cachedSummoners,
      ...clonePlainValue(cachedSummoners)
    }
  }
}

export function normalizeSavedFilterPresets(raw: unknown): SavedAdvancedFilterPreset[] {
  if (!Array.isArray(raw)) {
    return []
  }

  const normalized: SavedAdvancedFilterPreset[] = []
  const seenIds = new Set<string>()

  for (const item of raw) {
    if (!isPlainRecord(item)) {
      continue
    }

    if (
      item.version !== SAVED_ADVANCED_FILTER_PRESET_VERSION ||
      typeof item.id !== 'string' ||
      item.id.length === 0 ||
      seenIds.has(item.id) ||
      typeof item.name !== 'string'
    ) {
      continue
    }

    const name = normalizePresetName(item.name)

    if (!name || !isValidFilterState(item.state) || !hasPredicate(item.state)) {
      continue
    }

    const createdAt =
      typeof item.createdAt === 'number' && Number.isFinite(item.createdAt) ? item.createdAt : 0
    const updatedAt =
      typeof item.updatedAt === 'number' && Number.isFinite(item.updatedAt)
        ? item.updatedAt
        : createdAt

    seenIds.add(item.id)
    normalized.push({
      version: SAVED_ADVANCED_FILTER_PRESET_VERSION,
      id: item.id,
      name,
      state: serializeFilterStateForPreset(item.state),
      createdAt,
      updatedAt
    })

    if (normalized.length >= SAVED_ADVANCED_FILTER_PRESETS_MAX_COUNT) {
      break
    }
  }

  return normalized
}
