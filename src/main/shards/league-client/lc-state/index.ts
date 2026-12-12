import {
  ChampSelectSummoner,
  GridChamp,
  OngoingChampionSwap,
  SkinSelectorInfo
} from '@shared/types/league-client/champ-select'
import { Conversation } from '@shared/types/league-client/chat'
import { LcuEvent } from '@shared/types/league-client/event'
import { Ballot } from '@shared/types/league-client/honorV2'
import { isAxiosError } from 'axios'
import { compareStructural, computed, makeAutoObservable, observableRef, runInAction } from 'mobx'
import PQueue from 'p-queue'

import type { LeagueClientMainContext } from '..'
import { TaskRunner } from '../task-runner'
import { ChampSelectState } from './champ-select'
import { ChatState } from './chat'
import { EntitlementsState } from './entitlements'
import { GameDataState } from './game-data'
import { GameflowState } from './gameflow'
import { HonorState } from './honor'
import { LeagueSessionState } from './league-session'
import { LobbyState } from './lobby'
import { LobbyTeamBuilderState } from './lobby-team-builder'
import { LoginState } from './login'
import { MatchmakingState } from './matchmaking'
import { SummonerState } from './summoner'

type InitializationProgress = {
  currentId: string | null
  finished: string[]
  all: string[]
}

class InitializationState {
  progress: InitializationProgress | null = null

  setProgress(progress: InitializationProgress | null) {
    this.progress = progress
  }

  constructor() {
    makeAutoObservable(this, {
      progress: observableRef
    })
  }
}

export class LeagueClientData {
  private _stateInitializer = new TaskRunner()

  public initialization = new InitializationState()

  public gameflow = new GameflowState()
  public chat = new ChatState()
  public honor = new HonorState()
  public champSelect = new ChampSelectState()
  public login = new LoginState()
  public lobby = new LobbyState()
  public summoner = new SummonerState()
  public matchmaking = new MatchmakingState()
  public gameData = new GameDataState()
  public entitlements = new EntitlementsState()
  public leagueSession = new LeagueSessionState()
  public lobbyTeamBuilder = new LobbyTeamBuilderState()

  constructor(private readonly _context: LeagueClientMainContext) {
    this._initStateInitializer()
  }

  private _onLcuNotConnectedFnSubs: Function[] = []

  private _onLcuNotConnected(fn: Function) {
    this._onLcuNotConnectedFnSubs.push(fn)
  }

  private _initStateInitializer() {
    this._stateInitializer.createGroup('game-data', { concurrency: 3 })

    const set = new Set<string>()

    this._stateInitializer.on('start', () => {
      this.initialization.setProgress({
        currentId: null,
        finished: [],
        all: []
      })
    })

    this._stateInitializer.on('task-complete', ({ id }) => {
      set.add(id)

      this.initialization.setProgress({
        currentId: id,
        finished: Array.from(set.values()),
        all: Array.from(this._stateInitializer.tasks.values().map((v) => v.id))
      })
    })

    this._stateInitializer.on('stop', () => {
      set.clear()
      this.initialization.setProgress(null)
    })
  }

  private _syncLcuGameflow() {
    this._context.mobxUtils.propSync(this._context.namespace, 'gameflow', this.gameflow, [
      'phase',
      'session'
    ])

    const loadPhase = async () => {
      const phase = await this._context.leagueClient.api.gameflow.getPhase()
      this.gameflow.setPhase(phase.data)
    }

    const loadSession = async () => {
      const session = await this._context.leagueClient.api.gameflow.getSession()
      this.gameflow.setSession(session.data)
    }

    this._stateInitializer.register('gameflow-phase', loadPhase)
    this._stateInitializer.register('gameflow-session', loadSession)

    this._onLcuNotConnected(() => {
      this.gameflow.setPhase(null)
      this.gameflow.setSession(null)
    })

    this._context.leagueClient.events.on('/lol-gameflow/v1/gameflow-phase', (event) => {
      this.gameflow.setPhase(event.data)
    })

    this._context.leagueClient.events.on('/lol-gameflow/v1/session', (event) => {
      this.gameflow.setSession(event.data)
    })
  }

  private _syncLcuLobby() {
    this._context.mobxUtils.propSync(this._context.namespace, 'lobby', this.lobby, [
      'lobby',
      'receivedInvitations'
    ])

    const loadLobby = async () => {
      try {
        const lb = (await this._context.leagueClient.api.lobby.getLobby()).data
        this.lobby.setLobby(lb)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          this.lobby.setLobby(null)
          return
        }

        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-lobby')
        this._context.logger.warn(`Failed to get lobby`, error)
      }
    }

    const loadReceivedInvitations = async () => {
      try {
        const inv = (await this._context.leagueClient.api.lobby.getReceivedInvitations()).data
        this.lobby.setReceivedInvitations(inv)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          this.lobby.setReceivedInvitations([])
          return
        }

        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-received-invitations'
        )
        this._context.logger.warn(`Failed to get received invitations`, error)
      }
    }

    this._stateInitializer.register('lobby-lobby', loadLobby)
    this._stateInitializer.register('lobby-received-invitations', loadReceivedInvitations)

    this._onLcuNotConnected(() => {
      this.lobby.setLobby(null)
      this.lobby.setReceivedInvitations([])
    })

    this._context.leagueClient.events.on('/lol-lobby/v2/lobby', (event) => {
      this.lobby.setLobby(event.data)
    })

    this._context.leagueClient.events.on('/lol-lobby/v2/received-invitations', (event) => {
      this.lobby.setReceivedInvitations(event.data)
    })
  }

  private _syncLcuLogin() {
    this._context.mobxUtils.propSync(
      this._context.namespace,
      'login',
      this.login,
      'loginQueueState'
    )

    const loadLoginQueueState = async () => {
      try {
        const q = (await this._context.leagueClient.api.login.getLoginQueueState()).data
        this.login.setLoginQueueState(q)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          this.login.setLoginQueueState(null)
          return
        }

        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-login-queue-state'
        )
        this._context.logger.warn(`Failed to get login queue state`, error)
      }
    }

    this._stateInitializer.register('login-login-queue-state', loadLoginQueueState)

    this._onLcuNotConnected(() => {
      this.login.setLoginQueueState(null)
    })

    this._context.leagueClient.events.on('/lol-login/v1/login-queue-state', (event) => {
      this.login.setLoginQueueState(event.data)
    })

    this._context.mobxUtils.reaction(
      () => !!this.login.loginQueueState,
      (isQueueing) => {
        if (isQueueing) {
          this._context.logger.debug(`正在登录排队中`)
        }
      },
      { fireImmediately: true }
    )
  }

  private _syncLcuSummoner() {
    this._context.mobxUtils.propSync(this._context.namespace, 'summoner', this.summoner, [
      'me',
      'profile'
    ])

    const loadCurrentSummoner = async () => {
      try {
        const data = (await this._context.leagueClient.api.summoner.getCurrentSummoner()).data
        this.summoner.setMe(data)
        this.summoner.setNewIdSystemEnabled(Boolean(data.tagLine))
      } catch (error) {
        // sometimes it's not loaded yet but will receive the lcu event update soon
        if (isAxiosError(error) && error.response?.status === 404) {
          this.summoner.setMe(null)
          return
        }

        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-summoner')
        this._context.logger.warn(`Failed to get summoner`, error)
      }
    }

    // 由于优先级设置, 一定会在 login-queue 之后加载
    this._stateInitializer.register('summoner-current-summoner', loadCurrentSummoner)

    this._onLcuNotConnected(() => {
      this.summoner.setMe(null)
      this.summoner.setProfile(null)
      this.summoner.setNewIdSystemEnabled(false)
    })

    // 此部分仅跟随 current-summoner 之后加载. 因为它不重要
    this._context.mobxUtils.reaction(
      () => this.summoner.me,
      async (me) => {
        if (me && !this.summoner.profile) {
          try {
            const { data } =
              await this._context.leagueClient.api.summoner.getCurrentSummonerProfile()
            this.summoner.setProfile(data)
          } catch (error) {
            this._context.ipc.sendEvent(
              this._context.namespace,
              'error-sync-data',
              'get-summoner-profile'
            )
            this._context.logger.warn(`Failed to get summoner profile`, error)
          }
        }
      }
    )

    this._context.leagueClient.events.on('/lol-summoner/v1/current-summoner', (event) => {
      this.summoner.setMe(event.data)
      this.summoner.setNewIdSystemEnabled(Boolean(event.data?.tagLine))
    })

    this._context.leagueClient.events.on(
      '/lol-summoner/v1/current-summoner/summoner-profile',
      (event) => {
        this.summoner.setProfile(event.data)
      }
    )
  }

  private _syncLcuEntitlements() {
    this._context.mobxUtils.propSync(
      this._context.namespace,
      'entitlements',
      this.entitlements,
      'token'
    )

    // 如果是 500 失败，会永远重试
    let timer: NodeJS.Timeout | null = null
    const cancelRetryTimer = () => {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
    }

    const loadEntitlementsToken = async () => {
      try {
        const token = (await this._context.leagueClient.api.entitlements.getEntitlementsToken())
          .data

        cancelRetryTimer()
        this.entitlements.setToken(token)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          cancelRetryTimer()
          this.entitlements.setToken(null)
          return
        }

        // retry in 5s
        cancelRetryTimer()
        timer = setTimeout(() => {
          loadEntitlementsToken()
        }, 5000)

        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-entitlements-token'
        )
        this._context.logger.warn(`Failed to get entitlements token`, error)
      }
    }

    this._stateInitializer.register('entitlements-token', loadEntitlementsToken, { priority: 200 })

    this._onLcuNotConnected(() => {
      cancelRetryTimer()
      this.entitlements.setToken(null)
    })

    this._context.leagueClient.events.on('/entitlements/v1/token', (event) => {
      cancelRetryTimer()
      this.entitlements.setToken(event.data)
    })
  }

  private _syncLcuLeagueSession() {
    this._context.mobxUtils.propSync(
      this._context.namespace,
      'leagueSession',
      this.leagueSession,
      'token'
    )

    let timer: NodeJS.Timeout | null = null
    const cancelRetryTimer = () => {
      if (timer) {
        clearTimeout(timer)
        timer = null
      }
    }

    const loadLeagueSessionToken = async () => {
      try {
        const token = (await this._context.leagueClient.api.leagueSession.getToken()).data

        cancelRetryTimer()
        this.leagueSession.setToken(token)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          cancelRetryTimer()
          this.leagueSession.setToken(null)
          return
        }

        // retry in 5s
        cancelRetryTimer()
        timer = setTimeout(() => {
          loadLeagueSessionToken()
        }, 5000)

        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-league-session-token'
        )
        this._context.logger.warn(`Failed to get league session token`, error)
      }
    }

    this._stateInitializer.register('league-session-league-session-token', loadLeagueSessionToken, {
      priority: 200
    })

    this._onLcuNotConnected(() => {
      cancelRetryTimer()
      this.leagueSession.setToken(null)
    })

    this._context.leagueClient.events.on('/lol-league-session/v1/league-session-token', (event) => {
      cancelRetryTimer()
      this.leagueSession.setToken(event.data)
    })
  }

  private _syncLcuMatchmaking() {
    this._context.mobxUtils.propSync(this._context.namespace, 'matchmaking', this.matchmaking, [
      'readyCheck',
      'search'
    ])

    const { leagueClient } = this._context

    const sync = <T>(
      resource: string,
      load: (signal: AbortSignal) => Promise<{ data: T }>,
      set: (value: T | null) => void
    ) => {
      let snapshot: AbortController | undefined

      this._stateInitializer.register(`matchmaking-${resource}`, async () => {
        const controller = new AbortController()
        snapshot = controller

        try {
          const { data } = await load(controller.signal)
          if (!controller.signal.aborted) {
            set(data)
          }
        } catch (error) {
          if (
            !controller.signal.aborted &&
            !(isAxiosError(error) && error.response?.status === 404)
          ) {
            this._context.logger.warn(`Failed to get matchmaking ${resource}`, error)
          }
        }
      })

      leagueClient.events.on<LcuEvent<T>>(`/lol-matchmaking/v1/${resource}`, (event) => {
        snapshot?.abort()
        set(event.eventType === 'Delete' ? null : event.data)
      })

      this._onLcuNotConnected(() => {
        snapshot?.abort()
        set(null)
      })
    }

    sync(
      'ready-check',
      (signal) => leagueClient.api.matchmaking.getReadyCheck({ signal }),
      (readyCheck) => this.matchmaking.setReadyCheck(readyCheck)
    )
    sync(
      'search',
      (signal) => leagueClient.api.matchmaking.getSearch({ signal }),
      (search) => this.matchmaking.setSearch(search)
    )
  }

  private _syncLcuChat() {
    this._context.mobxUtils.propSync(this._context.namespace, 'chat', this.chat, [
      'me',
      'participants.postGame',
      'participants.customGame',
      'participants.championSelect',
      'conversations.postGame',
      'conversations.customGame',
      'conversations.championSelect'
    ])

    const loadMe = async () => {
      try {
        const me = (await this._context.leagueClient.api.chat.getMe()).data
        this.chat.setMe(me)
      } catch (error) {
        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-me')
        this._context.logger.warn(`Failed to get me`, error)
      }
    }

    const loadConversation = async () => {
      try {
        const cvs = (await this._context.leagueClient.api.chat.getConversations()).data

        const t: Promise<any>[] = []
        for (const c of cvs) {
          const _load = async () => {
            switch (c.type) {
              case 'championSelect':
                if (!c.id.includes('lol-champ-select')) {
                  return
                }

                this.chat.setConversationChampSelect(c)
                const ids1 = (
                  await this._context.leagueClient.api.chat.getChatParticipants(c.id)
                ).data.map((cc) => cc.summonerId)
                runInAction(() => this.chat.setParticipantsChampSelect(ids1))
                break
              case 'postGame':
                this.chat.setConversationPostGame(c)
                const ids2 = (
                  await this._context.leagueClient.api.chat.getChatParticipants(c.id)
                ).data.map((cc) => cc.summonerId)
                runInAction(() => this.chat.setParticipantsPostGame(ids2))
                break
              case 'customGame':
                this.chat.setConversationCustomGame(c)
                const ids3 = (
                  await this._context.leagueClient.api.chat.getChatParticipants(c.id)
                ).data.map((cc) => cc.summonerId)
                runInAction(() => this.chat.setParticipantsCustomGame(ids3))
            }
          }
          t.push(_load())
        }

        Promise.allSettled(t)
      } catch (error: any) {
        if (error?.response?.data?.message !== 'not connected to RC chat yet') {
          this._context.ipc.sendEvent(
            this._context.namespace,
            'error-sync-data',
            'get-conversations'
          )
          this._context.logger.warn(`Failed to get conversations`, error)
        }
      }
    }

    this._stateInitializer.register('chat-me', loadMe)
    this._stateInitializer.register('chat-conversations', loadConversation)

    this._onLcuNotConnected(() => {
      this.chat.setConversationChampSelect(null)
      this.chat.setConversationCustomGame(null)
      this.chat.setConversationPostGame(null)
      this.chat.setMe(null)
      this.chat.setParticipantsChampSelect(null)
      this.chat.setParticipantsCustomGame(null)
      this.chat.setParticipantsPostGame(null)
    })

    this._context.leagueClient.events.on<LcuEvent<Conversation>>(
      '/lol-chat/v1/conversations/:id',
      (event, { id }) => {
        if (event.eventType === 'Delete') {
          const decodedId = decodeURIComponent(id) // 需要解码
          if (this.chat.conversations.championSelect?.id === decodedId) {
            runInAction(() => {
              this.chat.setConversationChampSelect(null)
              this.chat.setParticipantsChampSelect(null)
            })
          } else if (this.chat.conversations.postGame?.id === decodedId) {
            runInAction(() => {
              this.chat.setConversationPostGame(null)
              this.chat.setParticipantsPostGame(null)
            })
          } else if (this.chat.conversations.customGame?.id === decodedId) {
            runInAction(() => {
              this.chat.setConversationCustomGame(null)
              this.chat.setParticipantsPostGame(null)
            })
          }
          return
        }

        switch (event.data.type) {
          case 'championSelect':
            if (!event.data.id.includes('lol-champ-select')) {
              return
            }

            if (event.eventType === 'Create') {
              runInAction(() => {
                this.chat.setConversationChampSelect(event.data)
                this.chat.setParticipantsChampSelect([])
              })
            } else if (event.eventType === 'Update') {
              this.chat.setConversationChampSelect(event.data)
            }
            break
          case 'postGame':
            if (event.eventType === 'Create') {
              runInAction(() => {
                this.chat.setConversationPostGame(event.data)
                this.chat.setParticipantsPostGame([])
              })
            } else if (event.eventType === 'Update') {
              this.chat.setConversationPostGame(event.data)
            }
            break

          case 'customGame':
            if (event.eventType === 'Create') {
              runInAction(() => {
                this.chat.setConversationCustomGame(event.data)
                this.chat.setParticipantsCustomGame([])
              })
            } else if (event.eventType === 'Update') {
              this.chat.setConversationCustomGame(event.data)
            }
            break
        }
      }
    )

    // 监测用户进入房间
    this._context.leagueClient.events.on(
      '/lol-chat/v1/conversations/:conversationId/messages/:messageId',
      (event, param) => {
        if (event.data && event.data.type === 'system' && event.data.body === 'joined_room') {
          if (!event.data.fromSummonerId) {
            return
          }

          if (
            this.chat.conversations.championSelect &&
            this.chat.conversations.championSelect.id === param.conversationId
          ) {
            const p = Array.from(
              new Set([...(this.chat.participants.championSelect ?? []), event.data.fromSummonerId])
            )
            this.chat.setParticipantsChampSelect(p)
          } else if (
            this.chat.conversations.postGame &&
            this.chat.conversations.postGame.id === param.conversationId
          ) {
            const p = Array.from(
              new Set([...(this.chat.participants.postGame ?? []), event.data.fromSummonerId])
            )
            this.chat.setParticipantsPostGame(p)
          } else if (
            this.chat.conversations.customGame &&
            this.chat.conversations.customGame.id === param.conversationId
          ) {
            const p = Array.from(
              new Set([...(this.chat.participants.customGame ?? []), event.data.fromSummonerId])
            )
            this.chat.setParticipantsCustomGame(p)
          }
        }
      }
    )

    this._context.leagueClient.events.on('/lol-chat/v1/me', (event) => {
      if (event.eventType === 'Update' || event.eventType === 'Create') {
        this.chat.setMe(event.data)
        return
      }

      this.chat.setMe(null)
    })
  }

  private _syncLcuChampSelect() {
    this._context.mobxUtils.propSync(this._context.namespace, 'champSelect', this.champSelect, [
      'session',
      'currentPickableChampionIds',
      'currentBannableChampionIds',
      'disabledChampionIds',
      'currentChampion',
      'ongoingChampionSwap',
      'skinSelectorInfo'
    ])

    this._context.mobxUtils.propSync(
      this._context.namespace,
      'champSelect',
      this.champSelect,
      'gridChampions',
      { raw: false }
    )

    const loadSession = async () => {
      try {
        const session = (await this._context.leagueClient.api.champSelect.getSession()).data
        this.champSelect.setSession(session)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          this.champSelect.setSession(null)
          return
        }

        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-champ-select-session'
        )
        this._context.logger.warn(`Failed to get champ-select session`, error)
      }
    }

    const loadPickables = async () => {
      try {
        const pickables = (await this._context.leagueClient.api.champSelect.getPickableChampIds())
          .data
        this.champSelect.setCurrentPickableChampionArray(pickables)
        this._context.logger.debug(`Load pickable champion list, ${pickables.length} champions`)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          this.champSelect.setCurrentPickableChampionArray([])
          return
        }

        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-pickable-champ-ids'
        )
        this._context.logger.warn(`Failed to get pickable champion list`, error)
      }
    }

    const loadBannables = async () => {
      try {
        const bannables = (await this._context.leagueClient.api.champSelect.getBannableChampIds())
          .data
        this.champSelect.setCurrentBannableChampionArray(bannables)
        this._context.logger.debug(`Load bannable champion list, ${bannables.length} champions`)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          this.champSelect.setCurrentBannableChampionArray([])
          return
        }

        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-bannable-champ-ids'
        )
        this._context.logger.warn(`Failed to get bannable champion list`, error)
      }
    }

    // 尝试在之后加载, 包含比较绕的初始化逻辑
    let isCellSummonerUpdated = false
    this._context.mobxUtils.reaction(
      () => this.champSelect.session,
      async (session) => {
        if (!isCellSummonerUpdated && session) {
          const self = session.myTeam.find((t) => t.cellId === session.localPlayerCellId)
          if (self) {
            try {
              const s = await this._context.leagueClient.api.champSelect.getSummoner(self.cellId)

              // 如果没有被更新，用于区分首次加载的情况
              if (!isCellSummonerUpdated) {
                this.champSelect.setSelfSummoner(s.data)
                isCellSummonerUpdated = true
              }
            } catch (error) {
              this._context.ipc.sendEvent(
                this._context.namespace,
                'error-sync-data',
                'get-self-summoner'
              )
              this._context.logger.warn(`Failed to get self summoner`, error)
            }
          }
        }
      },
      { fireImmediately: true }
    )

    const selfSummonerExtracted = computed(() => {
      if (!this.champSelect.selfSummoner) {
        return null
      }

      const { championId, cellId, isActingNow, isPickIntenting } = this.champSelect.selfSummoner

      return {
        championId,
        cellId,
        isActingNow,
        isPickIntenting
      }
    })

    this._context.mobxUtils.reaction(
      () => selfSummonerExtracted.get(),
      (s) => {
        this._context.logger.debug(`Self Summoner Cell: ${JSON.stringify(s)}`)
      },
      { equals: compareStructural }
    )

    const gridChampionsQueue = new PQueue({ concurrency: 6 })

    this._onLcuNotConnected(() => {
      this.champSelect.setSelfSummoner(null)
      isCellSummonerUpdated = false
      gridChampionsQueue.clear()
    })

    const loadCurrentChampion = async () => {
      try {
        const c = (await this._context.leagueClient.api.champSelect.getCurrentChamp()).data
        this.champSelect.setCurrentChampion(c)
        this._context.logger.debug(
          `Current selected champion: ${this.gameData.champions[c]?.name || c}`
        )
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          this.champSelect.setCurrentChampion(null)
          this._context.logger.debug(`Current selected champion: none`)
          return
        }

        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-current-champion'
        )
        this._context.logger.warn(`Failed to get current selected champion`, error)
      }
    }

    // 在无尽狂潮 (SWARM) 模式后, 这个端点出现了
    const loadDisabledChampions = async () => {
      try {
        const c = (await this._context.leagueClient.api.champSelect.getDisabledChampions()).data
        this.champSelect.setDisabledChampionIds(c)
        this._context.logger.debug(`Disabled champions: ${c}`)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          this.champSelect.setDisabledChampionIds([])
          this._context.logger.debug(`Disabled champions: none`)
          return
        }

        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-disabled-champions'
        )
        this._context.logger.warn(`Failed to get disabled champions`, error)
      }
    }

    const loadOngoingChampionSwap = async () => {
      try {
        const trade = (await this._context.leagueClient.api.champSelect.getOngoingChampionSwap())
          .data
        this.champSelect.setOngoingChampionSwap(trade)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          this.champSelect.setOngoingChampionSwap(null)
          return
        }

        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-ongoing-champion-swap'
        )
        this._context.logger.warn(`Failed to get ongoing champion swap`, error)
      }
    }

    const fillGridChampions = async (champs: GridChamp[]) => {
      for (const champ of champs) {
        gridChampionsQueue.add(async () => {
          try {
            const { data } = await this._context.leagueClient.api.champSelect.getGridChamp(champ.id)
            this.champSelect.setGridChampion(data)
            this._context.mobxUtils.notifyStatePropChange(
              this._context.namespace,
              'champSelect',
              `gridChampions[${champ.id}]`,
              data,
              { action: 'update', raw: true }
            )
          } catch (error) {
            // just skip
            this._context.logger.warn(`Failed to load grid champions: ${champ.id}`, error)
          }
        })
      }

      await gridChampionsQueue.onIdle()
    }

    const loadAllGridChampionsAndFillGridChampions = async () => {
      try {
        const champs = (await this._context.leagueClient.api.champSelect.getAllGridChamps()).data
        await fillGridChampions(champs)
      } catch (error) {
        this._context.logger.warn(`Failed to get all grid champions`, error)
      }
    }

    const loadSkinSelectorInfo = async () => {
      try {
        const info = (await this._context.leagueClient.api.champSelect.getSkinSelectorInfo()).data
        this.champSelect.setSkinSelectorInfo(info)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          this.champSelect.setSkinSelectorInfo(null)
          return
        }

        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-skin-selector-info'
        )
        this._context.logger.warn(`Failed to get skin selector info`, error)
      }
    }

    this._stateInitializer.register('champ-select-skin-selector-info', loadSkinSelectorInfo)
    this._stateInitializer.register('champ-select-session', loadSession)
    this._stateInitializer.register('champ-select-current-champion', loadCurrentChampion)
    this._stateInitializer.register('champ-select-disabled-champions', loadDisabledChampions)
    this._stateInitializer.register('champ-select-ongoing-champion-swap', loadOngoingChampionSwap)
    this._stateInitializer.register('champ-select-pickable-champ-ids', loadPickables)
    this._stateInitializer.register('champ-select-bannable-champ-ids', loadBannables)
    this._stateInitializer.register(
      'champ-select-all-grid-champions',
      loadAllGridChampionsAndFillGridChampions
    )

    this._onLcuNotConnected(() => {
      this.champSelect.setCurrentBannableChampionArray([])
      this.champSelect.setCurrentChampion(null)
      this.champSelect.setCurrentPickableChampionArray([])
      this.champSelect.setDisabledChampionIds([])
      this.champSelect.setOngoingChampionSwap(null)
      this.champSelect.setSelfSummoner(null)
      this.champSelect.setSession(null)
      this.champSelect.setSkinSelectorInfo(null)
    })

    // 额外的检查步骤, 下同
    this._context.mobxUtils.reaction(
      () => this.gameflow.session?.phase,
      async (phase) => {
        if (
          phase === 'ChampSelect' &&
          this.champSelect.currentPickableChampionIdArray.length === 0
        ) {
          const { data } = await this._context.leagueClient.api.champSelect.getPickableChampIds()
          if (data.length) {
            this.champSelect.setCurrentPickableChampionArray(data)
          }
        }
      }
    )

    // 额外的检查步骤
    this._context.mobxUtils.reaction(
      () => this.gameflow.session?.phase,
      async (phase) => {
        if (
          phase === 'ChampSelect' &&
          this.champSelect.currentPickableChampionIdArray.length === 0
        ) {
          const { data } = await this._context.leagueClient.api.champSelect.getBannableChampIds()
          if (data.length) {
            this.champSelect.setCurrentBannableChampionArray(data)
          }
        }
      }
    )

    this._context.leagueClient.events.on<LcuEvent<number[]>>(
      '/lol-champ-select/v1/bannable-champion-ids',
      (event) => {
        if (event.eventType === 'Delete') {
          this.champSelect.setCurrentBannableChampionArray([])
        } else {
          this._context.logger.debug(
            `Update bannable champion list, ${event.data?.length} champions`
          )
          this.champSelect.setCurrentBannableChampionArray(event.data)
        }
      }
    )

    this._context.leagueClient.events.on<LcuEvent<ChampSelectSummoner>>(
      '/lol-champ-select/v1/summoners/*',
      (event) => {
        if (event.data && event.data.isSelf) {
          isCellSummonerUpdated = true
          this.champSelect.setSelfSummoner(event.data)
        }
      }
    )

    this._context.leagueClient.events.on('/lol-champ-select/v1/session', (event) => {
      if (event.eventType === 'Delete') {
        this.champSelect.setSession(null)
        this.champSelect.setSelfSummoner(null)
      } else {
        this.champSelect.setSession(event.data)
      }
    })

    this._context.leagueClient.events.on<LcuEvent<number[]>>(
      '/lol-champ-select/v1/pickable-champion-ids',
      (event) => {
        if (event.eventType === 'Delete') {
          this.champSelect.setCurrentPickableChampionArray([])
        } else {
          this._context.logger.debug(
            `Update pickable champion list, ${event.data?.length} champions`
          )
          this.champSelect.setCurrentPickableChampionArray(event.data)
        }
      }
    )

    this._context.leagueClient.events.on<LcuEvent<number>>(
      '/lol-champ-select/v1/current-champion',
      (event) => {
        this._context.logger.debug(
          `Current selected champion: ${this.gameData.champions[event.data]?.name || event.data}`
        )

        if (event.eventType === 'Delete') {
          this.champSelect.setCurrentChampion(null)
        }

        this.champSelect.setCurrentChampion(event.data)
      }
    )

    this._context.leagueClient.events.on('/lol-champ-select/v1/disabled-champion-ids', (event) => {
      if (event.data?.length !== 0) {
        this._context.logger.debug(`Disabled champions: ${event.data?.length}`)
      }

      if (event.eventType === 'Delete') {
        this.champSelect.setDisabledChampionIds([])
      } else {
        this.champSelect.setDisabledChampionIds(event.data)
      }
    })

    this._context.leagueClient.events.on<LcuEvent<OngoingChampionSwap>>(
      '/lol-champ-select/v1/ongoing-champion-swap',
      (event) => {
        if (event.eventType === 'Delete') {
          this.champSelect.setOngoingChampionSwap(null)
          return
        }

        this.champSelect.setOngoingChampionSwap(event.data)
      }
    )

    this._context.leagueClient.events.on<LcuEvent<GridChamp>>(
      '/lol-champ-select/v1/grid-champions/*',
      (event) => {
        this.champSelect.setGridChampion(event.data)
        this._context.mobxUtils.notifyStatePropChange(
          this._context.namespace,
          'champSelect',
          `gridChampions[${event.data.id}]`,
          event.data,
          { action: 'update', raw: true }
        )
      }
    )

    this._context.leagueClient.events.on<LcuEvent<SkinSelectorInfo>>(
      '/lol-champ-select/v1/skin-selector-info',
      (event) => {
        if (event.eventType === 'Delete') {
          this.champSelect.setSkinSelectorInfo(null)
          return
        }

        this.champSelect.setSkinSelectorInfo(event.data)
      }
    )
  }

  private _syncLcuHonor() {
    this._context.mobxUtils.propSync(this._context.namespace, 'honor', this.honor, 'ballot')

    const loadBallot = async () => {
      try {
        this.honor.setBallot((await this._context.leagueClient.api.honor.getV2Ballot()).data)
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 404) {
          this.honor.setBallot(null)
          return
        }

        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-honor-ballot')
        this._context.logger.warn(`Failed to get honor ballot`, error)
      }
    }

    this._stateInitializer.register('honor-ballot', loadBallot)

    this._onLcuNotConnected(() => {
      this.honor.setBallot(null)
    })

    this._context.leagueClient.events.on<LcuEvent<Ballot>>(
      '/lol-honor-v2/v1/ballot',
      async (event) => {
        if (event.eventType === 'Delete') {
          this.honor.setBallot(null)
          return
        }

        this.honor.setBallot(event.data)
      }
    )
  }

  private _syncLcuGameData() {
    this._context.mobxUtils.propSync(this._context.namespace, 'gameData', this.gameData, [
      'champions',
      'items',
      'perks',
      'perkstyles',
      'queues',
      'summonerSpells',
      'augments',
      'gameModeMutators',
      'maps'
    ])

    const loadSummonerSpells = async () => {
      try {
        const spells = (await this._context.leagueClient.api.gameData.getSummonerSpells()).data
        this.gameData.setSummonerSpells(
          spells.reduce((prev, cur) => {
            prev[cur.id] = cur
            return prev
          }, {})
        )
      } catch (error) {
        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-summoner-spells'
        )
        this._context.logger.warn(`Failed to get summoner spells`, error)
      }
    }

    const loadItems = async () => {
      try {
        const items = (await this._context.leagueClient.api.gameData.getItems()).data
        this.gameData.setItems(
          items.reduce((prev, cur) => {
            prev[cur.id] = cur
            return prev
          }, {})
        )
      } catch (error) {
        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-items')
        this._context.logger.warn(`Failed to get items`)
      }
    }

    const loadQueues = async () => {
      try {
        const queues = (await this._context.leagueClient.api.gameData.getQueues()).data
        if (Array.isArray(queues)) {
          const obj = queues.reduce((prev, cur) => {
            // 有多个队列 ID 为 0，忽略除第一个外的其他队列，第一个是自定义队列
            if (cur.id === 0 && prev[0]) {
              return prev
            }

            prev[cur.id] = cur
            return prev
          }, {})
          this.gameData.setQueues(obj)
        } else {
          this.gameData.setQueues(queues as any)
        }
      } catch (error) {
        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-queues')
        this._context.logger.warn(`Failed to get queues`)
      }
    }

    const loadPerks = async () => {
      try {
        const perks = (await this._context.leagueClient.api.gameData.getPerks()).data
        this.gameData.setPerks(
          perks.reduce((prev, cur) => {
            prev[cur.id] = cur
            return prev
          }, {})
        )
      } catch (error) {
        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-perks')
        this._context.logger.warn(`Failed to get perks`, error)
      }
    }

    const loadPerkstyles = async () => {
      try {
        const perkstyles = (await this._context.leagueClient.api.gameData.getPerkstyles()).data
        this.gameData.setPerkStyles({
          schemaVersion: perkstyles.schemaVersion,
          styles: perkstyles.styles.reduce((prev, cur) => {
            prev[cur.id] = cur
            return prev
          }, {})
        })
      } catch (error) {
        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-perkstyles')
        this._context.logger.warn(`Failed to get perkstyles`, error)
      }
    }

    const loadAugments = async () => {
      try {
        const augments = (await this._context.leagueClient.api.gameData.getAugments()).data
        this.gameData.setAugments(
          augments.reduce((prev, cur) => {
            prev[cur.id] = cur
            return prev
          }, {})
        )
      } catch (error) {
        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-augments')
        this._context.logger.warn(`Failed to get augments`, error)
      }
    }

    const loadChampions = async () => {
      try {
        const champions = (await this._context.leagueClient.api.gameData.getChampionSummary()).data
        this.gameData.setChampions(
          champions.reduce((prev, cur) => {
            prev[cur.id] = cur
            return prev
          }, {})
        )
      } catch (error) {
        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-champions')
        this._context.logger.warn(`Failed to get champions`, error)
      }
    }

    const loadMaps = async () => {
      try {
        const maps = (await this._context.leagueClient.api.gameData.getMaps()).data
        this.gameData.setMaps(
          maps.reduce((prev, cur) => {
            prev[cur.id] = cur
            return prev
          }, {})
        )
      } catch (error) {
        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-maps')
        this._context.logger.warn(`Failed to get maps`, error)
      }
    }

    const loadGameModeMutators = async () => {
      try {
        const gameModeMutators = (
          await this._context.leagueClient.api.gameData.getGameModeMutators()
        ).data
        this.gameData.setGameModeMutators(
          gameModeMutators.reduce((prev, cur) => {
            prev[cur.MapId] = cur
            return prev
          }, {})
        )
      } catch (error) {
        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-game-mode-mutators'
        )
        this._context.logger.warn(`Failed to get game mode mutators`, error)
      }
    }

    const loadChallenges = async () => {
      try {
        const challenges = (await this._context.leagueClient.api.gameData.getChallenges()).data
        this.gameData.setChallenges(challenges)
      } catch (error) {
        this._context.ipc.sendEvent(this._context.namespace, 'error-sync-data', 'get-challenges')
        this._context.logger.warn(`Failed to get challenges`, error)
      }
    }

    this._stateInitializer.register('game-data-summoner-spells', loadSummonerSpells, {
      group: 'game-data'
    })
    this._stateInitializer.register('game-data-items', loadItems, { group: 'game-data' })
    this._stateInitializer.register('game-data-queues', loadQueues, { group: 'game-data' })
    this._stateInitializer.register('game-data-perks', loadPerks, { group: 'game-data' })
    this._stateInitializer.register('game-data-perkstyles', loadPerkstyles, { group: 'game-data' })
    this._stateInitializer.register('game-data-augments', loadAugments, { group: 'game-data' })
    this._stateInitializer.register('game-data-champions', loadChampions, { group: 'game-data' })
    this._stateInitializer.register('game-data-game-mode-mutators', loadGameModeMutators, {
      group: 'game-data'
    })
    this._stateInitializer.register('game-data-maps', loadMaps, { group: 'game-data' })
    this._stateInitializer.register('game-data-challenges', loadChallenges, { group: 'game-data' })

    this._onLcuNotConnected(() => {
      // NO NEED TO CLEAR
    })
  }

  private _syncLcuLobbyTeamBuilder() {
    this._context.mobxUtils.propSync(
      this._context.namespace,
      'lobbyTeamBuilder',
      this.lobbyTeamBuilder,
      ['champSelect.subsetChampionList']
    )

    const loadSubsetChampionList = async () => {
      try {
        const { data } =
          await this._context.leagueClient.api.lobbyTeamBuilder.getChampSelectSubsetChampionList()
        this.lobbyTeamBuilder.champSelect.setSubsetChampionList(data)
      } catch (error) {
        this._context.ipc.sendEvent(
          this._context.namespace,
          'error-sync-data',
          'get-subset-champion-list'
        )
      }
    }

    this._stateInitializer.register(
      'lobby-team-builder-champ-select-subset-champion-list',
      loadSubsetChampionList
    )

    this._onLcuNotConnected(() => {
      this.lobbyTeamBuilder.champSelect.setSubsetChampionList([])
    })

    this._context.leagueClient.events.on<LcuEvent<number[]>>(
      '/lol-lobby-team-builder/champ-select/v1/subset-champion-list',
      (event) => {
        if (event.eventType === 'Delete') {
          this.lobbyTeamBuilder.champSelect.setSubsetChampionList([])
        } else {
          this.lobbyTeamBuilder.champSelect.setSubsetChampionList(event.data)
        }
      }
    )
  }

  init() {
    this._context.mobxUtils.propSync(
      this._context.namespace,
      'initialization',
      this.initialization,
      ['progress']
    )

    this._syncLcuGameflow()
    this._syncLcuChampSelect()
    this._syncLcuChat()
    this._syncLcuGameData()
    this._syncLcuHonor()
    this._syncLcuLobby()
    this._syncLcuLogin()
    this._syncLcuMatchmaking()
    this._syncLcuSummoner()
    this._syncLcuEntitlements()
    this._syncLcuLeagueSession()
    this._syncLcuLobbyTeamBuilder()

    this._watchLcuConnectionStateChange()
  }

  private _watchLcuConnectionStateChange() {
    this._context.mobxUtils.reaction(
      () => this._context.leagueClient.state.isConnected,
      (connected) => {
        if (connected) {
          this._stateInitializer.start()
        } else {
          if (this._stateInitializer.isRunning) {
            this._stateInitializer.stop()
          }

          this._onLcuNotConnectedFnSubs.forEach((fn) => fn())
        }
      }
    )
  }
}
