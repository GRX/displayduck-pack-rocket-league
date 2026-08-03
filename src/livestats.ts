// {
//     "MatchGuid": "",
//     "Players": [
//         {
//             "Name": "GRXY",
//             "PrimaryId": "Steam|76561198030098997|0",
//             "Shortcut": 5,
//             "TeamNum": 1,
//             "Score": 0,
//             "Goals": 0,
//             "Shots": 0,
//             "Assists": 0,
//             "Saves": 0,
//             "Touches": 0,
//             "CarTouches": 0,
//             "Demos": 0,
//             "bOnGround": true,
//             "bHasCar": true,
//             "Speed": 0.009755998849868774,
//             "Boost": 33
//         },
//         {
//             "Name": "Poncho",
//             "PrimaryId": "Unknown|0|0",
//             "Shortcut": 1,
//             "TeamNum": 0,
//             "Score": 0,
//             "Goals": 0,
//             "Shots": 0,
//             "Assists": 0,
//             "Saves": 0,
//             "Touches": 0,
//             "CarTouches": 0,
//             "Demos": 0
//         },
//         {
//             "Name": "Wolfman",
//             "PrimaryId": "Unknown|0|0",
//             "Shortcut": 6,
//             "TeamNum": 1,
//             "Score": 0,
//             "Goals": 0,
//             "Shots": 0,
//             "Assists": 0,
//             "Saves": 0,
//             "Touches": 0,
//             "CarTouches": 0,
//             "Demos": 0,
//             "bOnGround": true,
//             "bHasCar": true,
//             "Speed": 0.009035998955368996,
//             "Boost": 33
//         },
//         {
//             "Name": "Merlin",
//             "PrimaryId": "Unknown|0|0",
//             "Shortcut": 2,
//             "TeamNum": 0,
//             "Score": 0,
//             "Goals": 0,
//             "Shots": 0,
//             "Assists": 0,
//             "Saves": 0,
//             "Touches": 0,
//             "CarTouches": 0,
//             "Demos": 0
//         }
//     ],
//     "Game": {
//         "Teams": [
//             {
//                 "Name": "Blue",
//                 "TeamNum": 0,
//                 "Score": 0,
//                 "ColorPrimary": "1873FF",
//                 "ColorSecondary": "E5E5E5"
//             },
//             {
//                 "Name": "Orange",
//                 "TeamNum": 1,
//                 "Score": 0,
//                 "ColorPrimary": "C26418",
//                 "ColorSecondary": "E5E5E5"
//             }
//         ],
//         "TimeSeconds": 300,
//         "bOvertime": false,
//         "Ball": {
//             "Speed": 0,
//             "TeamNum": 255
//         },
//         "bReplay": false,
//         "bHasWinner": false,
//         "Winner": "",
//         "Arena": "UtopiaStadium_Lux_P",
//         "bHasTarget": true,
//         "Target": {
//             "Name": "GRXY",
//             "Shortcut": 5,
//             "TeamNum": 1
//         }
//     }
// }

import { signal, type Signal, type WidgetContext, type WidgetPayload } from '@displayduck/base';
import { createTcpSocket, type TcpSocket } from '@displayduck/socket';

export interface RocketLeagueMessage<T = Record<string, unknown>> {
  Event: string;
  Data: T;
}

const comparisonStats = [
  'Score',
  'Goals',
  'Assists',
  'Shots',
  'Saves',
  'Demos',
] as const;

type ComparisonStat = typeof comparisonStats[number];

let rocketLeagueMatchLifecycle: 'unknown' | 'active' | 'ended' = 'unknown';

export interface GoalScoreDetails {
  playerName: string | null;
  teamNum: number | null;
  ballSpeed: number | null;
  timeSeconds: number | null;
}

export class DisplayDuckWidget {
  public socket: TcpSocket | null = null;
  public showConfig: Signal<boolean>;
  public config: WidgetPayload;
  public showGoalAnimation: Signal<boolean>;
  public connected: Signal<boolean>;
  public inMatch: Signal<boolean>;
  public isReplay: Signal<boolean>;
  public goalScored: Signal<boolean>;
  public goalDetails: Signal<GoalScoreDetails | null>;
  public currentPlayerName: string | null = null;
  public currentPlayerShortcut: number | null = null;
  public currentPlayerTeam: number | null = null;
  public playerTeam: number | null = null;
  public opposingTeam: number | null = null;
  public status = 'NO ACTIVE MATCH';
  public state: Signal<Record<string, unknown> | null>;
  public lastEvent: RocketLeagueMessage | null = null;
  public error: string | null = null;

  private statusElement: HTMLElement | null = null;
  private socketUnsubscribers: Array<() => void> = [];
  private socketConnectInFlight: Promise<void> | null = null;
  private receiveBuffer = '';
  private readonly textDecoder = new TextDecoder();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private dataMonitorTimer: ReturnType<typeof setInterval> | null = null;
  private lastMessageAt = 0;
  private hasFocusedCurrentMatch = false;
  private focusRequired = false;
  private focusCheckInFlight = false;
  private lastFocusRepairAt = 0;
  private matchEnded = false;
  private rememberedPlayerTeam: number | null = null;

  public constructor(private readonly ctx: WidgetContext) {
    this.config = ctx.payload ?? {};
    this.showConfig = signal<boolean>(false);
    this.connected = signal<boolean>(false);
    this.inMatch = signal<boolean>(false);
    this.isReplay = signal<boolean>(false);
    this.goalScored = signal<boolean>(false);
    this.goalDetails = signal<GoalScoreDetails | null>(null);
    this.state = signal<Record<string, unknown> | null>(null);

    const configuredGoalAnimation = this.getConfigValue('goalAnimation');
    this.showGoalAnimation = signal<boolean>(
      typeof configuredGoalAnimation === 'boolean'
        ? configuredGoalAnimation
        : true,
    );
  }

  public afterRender(): void {
    this.statusElement =
      this.ctx.mount.querySelector<HTMLElement>('[data-role="status"]');

    this.updateStatusElement();

  }

  public onInit(): void {
    this.dataMonitorTimer = setInterval(() => {
      this.updateInactiveMatchState();
      void this.maintainFocus();
    }, 1000);

    // setInterval(() => {
    //   this.setGoalScored();
    // }, 6000);

    this.connect();
  }

  public onUpdate(payload: WidgetPayload): void {
    const hadLocalhostAccess = this.hasLocalhostAccessPermission();
    this.config = payload ?? {};
    const hasLocalhostAccess = this.hasLocalhostAccessPermission();
    const configuredGoalAnimation = this.getConfigValue('goalAnimation');
    this.showGoalAnimation.set(
      typeof configuredGoalAnimation === 'boolean'
        ? configuredGoalAnimation
        : true,
    );

    const canFocusCurrentMatch = rocketLeagueMatchLifecycle !== 'ended' || this.matchEnded;
    if (this.focusRequired && (!this.shouldAutoFocus() || !canFocusCurrentMatch)) {
      this.updateFocusRequirement(false);
    } else if (
      (this.inMatch() || this.matchEnded)
      && this.shouldAutoFocus()
      && canFocusCurrentMatch
    ) {
      this.updateFocusRequirement(true);
    }

    if (!hasLocalhostAccess) {
      this.disconnect();
      this.setEventAccessDeniedStatus();
      return;
    }

    if (!hadLocalhostAccess) {
      this.connect();
    }
  }

  public onDestroy(): void {
    this.disconnect();
    this.clearGoalScored();

    if (this.dataMonitorTimer) {
      clearInterval(this.dataMonitorTimer);
      this.dataMonitorTimer = null;
    }

    this.statusElement = null;
  }

  public connect(): void {
    if (this.socket?.connected || this.socketConnectInFlight) {
      return;
    }

    this.clearReconnectTimer();

    if (!this.hasLocalhostAccessPermission()) {
      this.setEventAccessDeniedStatus();
      return;
    }

    this.error = null;
    this.setStatus('CONNECTING TO ROCKET LEAGUE');

    const socket = createTcpSocket({
      host: '127.0.0.1',
      port: this.getStatsPort(),
      allowLocalhostAccess: this.hasLocalhostAccessPermission(),
    });

    this.socket = socket;
    this.receiveBuffer = '';
    this.lastMessageAt = 0;

    this.socketUnsubscribers = [
      socket.on('open', () => {
        if (this.socket !== socket) {
          return;
        }

        this.connected.set(true);
        this.error = null;
        this.lastMessageAt = 0;
        this.setStatus('CONNECTED TO ROCKET LEAGUE');
      }),
      socket.on('data', (data) => {
        if (this.socket !== socket) {
          return;
        }

        this.handleSocketData(data);
      }),
      socket.on('error', (payload) => {
        if (this.socket !== socket) {
          return;
        }

        this.error = payload.error;
      }),
      socket.on('close', (payload) => {
        if (this.socket !== socket) {
          return;
        }

        this.detachSocket(socket);
        this.connected.set(false);
        this.inMatch.set(false);
        this.isReplay.set(false);
        this.hasFocusedCurrentMatch = false;
        this.matchEnded = false;
        this.updateFocusRequirement(false);
        this.clearCurrentPlayer();
        this.state.set(null);
        this.clearGoalScored();
        this.lastMessageAt = 0;
        this.error = payload.error;

        this.setStatus('UNABLE TO CONNECT TO ROCKET LEAGUE');
        this.scheduleReconnect();
      }),
    ];

    this.socketConnectInFlight = socket.connect().catch((error: unknown) => {
      if (this.socket !== socket) {
        return;
      }

      this.detachSocket(socket);
      this.connected.set(false);
      this.inMatch.set(false);
      this.isReplay.set(false);
      this.hasFocusedCurrentMatch = false;
      this.matchEnded = false;
      this.updateFocusRequirement(false);
      this.clearCurrentPlayer();
      this.clearGoalScored();
      const message = error instanceof Error ? error.message : String(error);
      if (message.toLowerCase().includes('allow localhost access')) {
        this.setEventAccessDeniedStatus();
        return;
      }

      this.error = message;
      this.setStatus('UNABLE TO CONNECT TO ROCKET LEAGUE');
      this.scheduleReconnect();
    }).finally(() => {
      if (this.socketConnectInFlight) {
        this.socketConnectInFlight = null;
      }
    });
  }

  public disconnect(): void {
    this.clearReconnectTimer();

    const socket = this.socket;
    this.socket = null;
    this.detachSocket(socket);

    this.connected.set(false);
    this.inMatch.set(false);
    this.isReplay.set(false);
    this.hasFocusedCurrentMatch = false;
    this.matchEnded = false;
    this.updateFocusRequirement(false);
    this.clearCurrentPlayer();
    this.state.set(null);
    this.clearGoalScored();
    this.lastMessageAt = 0;
    this.setStatus('UNABLE TO CONNECT TO ROCKET LEAGUE');

    if (socket) {
      void socket.close();
    }
  }

  private handleSocketData(data: Uint8Array): void {
    const decodedChunk = this.textDecoder.decode(data, { stream: true });
    this.receiveBuffer += decodedChunk;
    this.receiveBuffer = this.receiveBuffer.replaceAll('\0', '');

    while (true) {
      const firstContent = this.receiveBuffer.search(/\S/);
      if (firstContent === -1) {
        this.receiveBuffer = '';
        return;
      }

      if (this.receiveBuffer[firstContent] !== '{') {
        this.receiveBuffer = this.receiveBuffer.slice(firstContent + 1);
        continue;
      }

      let depth = 0;
      let inString = false;
      let escaped = false;
      let end = -1;

      for (let index = firstContent; index < this.receiveBuffer.length; index += 1) {
        const character = this.receiveBuffer[index];

        if (inString) {
          if (escaped) {
            escaped = false;
          } else if (character === '\\') {
            escaped = true;
          } else if (character === '"') {
            inString = false;
          }
          continue;
        }

        if (character === '"') {
          inString = true;
        } else if (character === '{') {
          depth += 1;
        } else if (character === '}') {
          depth -= 1;
          if (depth === 0) {
            end = index + 1;
            break;
          }
        }
      }

      if (end === -1) {
        this.receiveBuffer = this.receiveBuffer.slice(firstContent);
        return;
      }

      const rawMessage = this.receiveBuffer.slice(firstContent, end);
      this.receiveBuffer = this.receiveBuffer.slice(end);

      try {
        const message = this.parseRocketLeagueMessage(rawMessage);
        if (!message) {
          throw new Error('Rocket League message has an unsupported shape.');
        }

        this.lastEvent = message;
        this.lastMessageAt = Date.now();
        this.error = null;
        this.handleRocketLeagueMessage(message);
      } catch (error) {
        this.error = error instanceof Error
          ? error.message
          : 'Failed to parse Rocket League message';
      }
    }
  }

  private parseRocketLeagueMessage(rawMessage: string): RocketLeagueMessage | null {
    let value: unknown = JSON.parse(rawMessage);

    if (this.isRecord(value) && 'message' in value) {
      value = value.message;
    }

    if (typeof value === 'string') {
      value = JSON.parse(value);
    }

    if (!this.isRecord(value) || typeof value.Event !== 'string') {
      return null;
    }

    let data: unknown = value.Data;
    if (typeof data === 'string') {
      data = JSON.parse(data);
    }

    return {
      Event: value.Event,
      Data: this.isRecord(data) ? data : {},
    };
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  private handleRocketLeagueMessage(message: RocketLeagueMessage): void {
    switch (message.Event) {
      case 'GoalScored': {
        this.handleGoalScored(message.Data);
        break;
      }

      case 'GoalReplayStart': {
        this.isReplay.set(true);
        break;
      }

      case 'GoalReplayEnd': {
        this.isReplay.set(false);
        break;
      }

      case 'UpdateState': {
        if (
          !this.matchEnded
          && rocketLeagueMatchLifecycle === 'ended'
          && this.isMatchState(message.Data)
        ) {
          this.matchEnded = true;
          this.isReplay.set(false);
          this.hasFocusedCurrentMatch = false;
          this.inMatch.set(true);
          this.state.set(message.Data);
          this.updateFocusRequirement(this.shouldAutoFocus());
          this.setStatus('MATCH ENDED');
        }

        if (this.matchEnded) {
          if (this.isMatchState(message.Data)) {
            this.isReplay.set(this.isReplayState(message.Data));
            this.state.set(message.Data);
            this.inMatch.set(true);
          } else {
            this.matchEnded = false;
            this.clearCurrentPlayer();
            this.isReplay.set(false);
            this.hasFocusedCurrentMatch = false;
            this.updateFocusRequirement(false);
            this.state.set(null);
            this.inMatch.set(false);
            this.setStatus('WAITING FOR MATCH START');
          }
          break;
        }

        if (this.isMatchState(message.Data)) {
          const isFirstLiveState = !this.hasFocusedCurrentMatch;
          if (rocketLeagueMatchLifecycle === 'unknown') {
            rocketLeagueMatchLifecycle = 'active';
          }
          this.hasFocusedCurrentMatch = true;
          this.updateCurrentPlayer(message.Data);
          const isReplay = this.isReplayState(message.Data);
          this.isReplay.set(isReplay);
          this.state.set(message.Data);
          this.inMatch.set(true);
          if (
            isFirstLiveState
            && !isReplay
            && rocketLeagueMatchLifecycle === 'active'
          ) {
            this.updateFocusRequirement(this.shouldAutoFocus());
          }
          this.setStatus('IN A MATCH');
        } else {
          this.clearCurrentPlayer();
          this.isReplay.set(false);
          this.hasFocusedCurrentMatch = false;
          this.updateFocusRequirement(false);
          this.state.set(null);
          this.clearGoalScored();
          this.inMatch.set(false);
          this.setStatus('WAITING FOR MATCH START');
        }

        break;
      }

      case 'MatchCreated':
      case 'MatchStarted':
      case 'RoundStarted': {
        rocketLeagueMatchLifecycle = 'active';
        this.matchEnded = false;
        if (message.Event === 'RoundStarted') {
          this.clearGoalScored();
        }
        if (message.Event === 'MatchCreated' || message.Event === 'MatchStarted') {
          this.clearCurrentPlayer();
          this.clearGoalScored();
        }
        if (message.Event !== 'RoundStarted') {
          this.hasFocusedCurrentMatch = false;
        }
        this.inMatch.set(true);
        this.setStatus('IN A MATCH');
        break;
      }

      case 'MatchEnded': {
        rocketLeagueMatchLifecycle = 'ended';
        this.isReplay.set(false);
        this.hasFocusedCurrentMatch = false;
        this.matchEnded = true;
        this.clearGoalScored();
        this.inMatch.set(this.isMatchState(this.state() ?? {}));
        this.setStatus('MATCH ENDED');
        break;
      }

      case 'MatchDestroyed': {
        rocketLeagueMatchLifecycle = 'ended';
        this.clearCurrentPlayer();
        this.isReplay.set(false);
        this.hasFocusedCurrentMatch = false;
        this.matchEnded = false;
        this.updateFocusRequirement(false);
        this.state.set(null);
        this.clearGoalScored();
        this.inMatch.set(false);
        this.setStatus('WAITING FOR MATCH START');
        break;
      }
    }
  }

  private getComparisonTotals(
    data: Record<string, unknown>,
  ): Record<ComparisonStat, [number, number]> {
    const totals = Object.fromEntries(
      comparisonStats.map((stat) => [stat, [0, 0]]),
    ) as Record<ComparisonStat, [number, number]>;
    const game = this.isRecord(data.Game) ? data.Game : null;
    const teams = game && Array.isArray(game.Teams) ? game.Teams : [];
    const players = Array.isArray(data.Players) ? data.Players : [];

    for (const team of teams) {
      if (!this.isRecord(team)) {
        continue;
      }

      const teamNum = this.getNumber(team.TeamNum);
      if (teamNum !== 0 && teamNum !== 1) {
        continue;
      }

      const score = this.getNumber(team.Score) ?? 0;
      totals.Score[teamNum] = score;
    }

    for (const player of players) {
      if (!this.isRecord(player)) {
        continue;
      }

      const teamNum = this.getNumber(player.TeamNum);
      if (teamNum !== 0 && teamNum !== 1) {
        continue;
      }

      for (const stat of comparisonStats) {
        if (stat === 'Score') {
          continue;
        }

        totals[stat][teamNum] += this.getNumber(player[stat]) ?? 0;
      }
    }

    return totals;
  }

  public comparisonShare(stat: string): number {
    const state = this.state();
    if (!state || !comparisonStats.includes(stat as ComparisonStat)) {
      return 50;
    }

    const [blue, orange] = this.getComparisonTotals(state)[stat as ComparisonStat];
    const left = this.leftTeamNum() === 0 ? blue : orange;
    const total = blue + orange;
    return total > 0 ? (left / total) * 100 : 50;
  }

  public leftTeamNum(): number {
    const team = this.playerTeam ?? this.rememberedPlayerTeam;

    return team === 0 || team === 1
      ? team
      : 0;
  }

  public rightTeamNum(): number {
    return this.leftTeamNum() === 0 ? 1 : 0;
  }

  public formatTime(value: unknown): string {
    const seconds = Math.max(0, Math.floor(this.getNumber(value) ?? 0));
    const minutesPart = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secondsPart = (seconds % 60).toString().padStart(2, '0');

    return `${minutesPart}:${secondsPart}`;
  }

  public formatBallSpeedMph(value: unknown): string {
    const speedKmh = this.getNumber(value);

    return speedKmh === null ? '--' : `${Math.round(speedKmh * 0.621371)} MPH`;
  }

  public formatBallSpeedKmh(value: unknown): string {
    const speedKmh = this.getNumber(value);

    return speedKmh === null ? '--' : `${Math.round(speedKmh)} KM/H`;
  }

  /** Local and offline matches may not contain a MatchGuid. */
  private isMatchState(data: Record<string, unknown>): boolean {
    const game = data.Game;
    const players = data.Players;

    const hasGame = game !== null && typeof game === 'object' && !Array.isArray(game);
    const hasPlayers = Array.isArray(players);

    return hasGame || hasPlayers;
  }

  private isReplayState(data: Record<string, unknown>): boolean {
    const game = this.isRecord(data.Game) ? data.Game : null;
    return data.bReplay === true || game?.bReplay === true;
  }

  private handleGoalScored(data: Record<string, unknown>): void {
    const scorer = this.isRecord(data.Scorer) ? data.Scorer : null;
    const ballLastTouch = this.isRecord(data.BallLastTouch)
      ? data.BallLastTouch
      : null;
    const rawBallSpeed = (
      this.getNumber(data.GoalSpeed)
      ?? (ballLastTouch ? this.getNumber(ballLastTouch.Speed) : null)
    );
    const playerName = scorer && typeof scorer.Name === 'string'
      ? scorer.Name.trim()
      : '';

    if (rawBallSpeed === 0 && playerName === '') {
      this.clearGoalScored();
      return;
    }

    this.goalDetails.set({
      playerName: playerName || null,
      teamNum: scorer ? this.getNumber(scorer.TeamNum) : null,
      ballSpeed: rawBallSpeed === null ? null : Math.round(rawBallSpeed),
      timeSeconds: this.getNumber(data.GoalTime),
    });

    this.setGoalScored();
  }

  private setGoalScored(): void {
    this.goalScored.set(true);
  }

  private clearGoalScored(): void {
    this.goalDetails.set(null);
    this.goalScored.set(false);
  }

  public isCurrentPlayer(player: unknown): boolean {
    if (!this.isRecord(player)) {
      return false;
    }

    const shortcut = this.getNumber(player.Shortcut);
    const team = this.getNumber(player.TeamNum);

    if (
      shortcut !== null
      && team !== null
      && this.currentPlayerShortcut !== null
      && this.currentPlayerTeam !== null
    ) {
      return shortcut === this.currentPlayerShortcut && team === this.currentPlayerTeam;
    }

    return (
      typeof player.Name === 'string'
      && this.currentPlayerName !== null
      && player.Name === this.currentPlayerName
    );
  }

  private updateCurrentPlayer(data: Record<string, unknown>): void {
    const game = this.isRecord(data.Game) ? data.Game : null;
    const target = game && this.isRecord(game.Target) ? game.Target : null;
    const isReplay = data.bReplay === true || game?.bReplay === true;

    if (isReplay) {
      return;
    }

    if (!target || game?.bHasTarget !== true) {
      this.clearCurrentPlayer(true);
      return;
    }

    this.currentPlayerName = typeof target.Name === 'string' ? target.Name : null;
    this.currentPlayerShortcut = this.getNumber(target.Shortcut);
    this.currentPlayerTeam = this.getNumber(target.TeamNum);
    this.playerTeam = this.currentPlayerTeam;
    if (this.currentPlayerTeam === 0 || this.currentPlayerTeam === 1) {
      this.rememberedPlayerTeam = this.currentPlayerTeam;
    }
    this.opposingTeam = this.currentPlayerTeam === 0
      ? 1
      : this.currentPlayerTeam === 1
        ? 0
        : null;
  }

  private clearCurrentPlayer(preserveTeam = false): void {
    this.currentPlayerName = null;
    this.currentPlayerShortcut = null;
    this.currentPlayerTeam = null;
    this.playerTeam = null;
    this.opposingTeam = null;
    if (!preserveTeam) {
      this.rememberedPlayerTeam = null;
    }
  }

  private getNumber(value: unknown): number | null {
    return typeof value === 'number' && Number.isFinite(value) ? value : null;
  }

  private getStatsPort(): number {
    const configuredPort = Number(this.getConfigValue('statsPort'));

    return Number.isInteger(configuredPort) && configuredPort > 0 && configuredPort <= 65535
      ? configuredPort
      : 49123;
  }

  private hasLocalhostAccessPermission(): boolean {
    return this.getConfigValue('allowEventAccess') === true;
  }

  private shouldAutoFocus(): boolean {
    return this.getConfigValue('autoFocus') === true
      && this.getConfigValue('allowFocusGrab') === true;
  }

  private updateFocusRequirement(required: boolean): void {
    if (this.focusRequired === required) {
      return;
    }

    this.focusRequired = required;
    void this.ctx.setRequireFocus(required).catch((error: unknown) => {
      if (required) {
        this.focusRequired = false;
      }
      console.error('Failed to update the Rocket League widget focus requirement.', error);
    });
  }

  private async maintainFocus(): Promise<void> {
    if (
      !this.focusRequired
      || !this.shouldAutoFocus()
      || (!this.inMatch() && !this.matchEnded)
      || (rocketLeagueMatchLifecycle === 'ended' && !this.matchEnded)
      || this.focusCheckInFlight
      || Date.now() - this.lastFocusRepairAt < 1500
    ) {
      return;
    }

    this.focusCheckInFlight = true;
    try {
      if (!(await this.ctx.isWidgetViewFocused())) {
        this.lastFocusRepairAt = Date.now();
        await this.ctx.focusWidgetView();
      }
    } catch (error: unknown) {
      console.error('Failed to verify the Rocket League widget focus.', error);
    } finally {
      this.focusCheckInFlight = false;
    }
  }

  private setEventAccessDeniedStatus(): void {
    this.connected.set(false);
    this.inMatch.set(false);
    this.isReplay.set(false);
    this.hasFocusedCurrentMatch = false;
    this.matchEnded = false;
    this.updateFocusRequirement(false);
    this.clearCurrentPlayer();
    this.state.set(null);
    this.lastMessageAt = 0;
    this.error = 'Enable localhost access in widget settings.';
    this.setStatus('ENABLE LOCALHOST ACCESS IN WIDGET SETTINGS');
  }

  private getConfigValue(key: string): unknown {
    const payloadConfig = this.config.config;

    if (!payloadConfig || typeof payloadConfig !== 'object' || Array.isArray(payloadConfig)) {
      return undefined;
    }

    return (payloadConfig as Record<string, unknown>)[key];
  }

  private isEffectsLevel(
    value: unknown,
  ): value is 'none' | 'reduced' | 'default' | 'max' | 'hurting' {
    return value === 'none'
      || value === 'reduced'
      || value === 'default'
      || value === 'max'
      || value === 'hurting';
  }

  private updateInactiveMatchState(): void {
    if (!this.connected() || this.matchEnded) {
      return;
    }

    if (!this.lastMessageAt || Date.now() - this.lastMessageAt >= 5000) {
      this.clearCurrentPlayer();
      this.isReplay.set(false);
      this.hasFocusedCurrentMatch = false;
      this.matchEnded = false;
      this.updateFocusRequirement(false);
      this.state.set(null);
      this.clearGoalScored();
      this.inMatch.set(false);
      this.setStatus('WAITING FOR MATCH START');
    }
  }

  private setStatus(status: string): void {
    if (this.status === status) {
      return;
    }

    this.status = status;
    this.updateStatusElement();
  }

  private updateStatusElement(): void {
    if (this.statusElement) {
      this.statusElement.textContent = this.status;
    }
  }

  private scheduleReconnect(): void {
    if (this.reconnectTimer || !this.hasLocalhostAccessPermission()) {
      return;
    }

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, 5000);
  }

  private clearReconnectTimer(): void {
    if (!this.reconnectTimer) {
      return;
    }

    clearTimeout(this.reconnectTimer);
    this.reconnectTimer = null;
  }

  private detachSocket(socket: TcpSocket | null): void {
    if (!socket) {
      return;
    }

    for (const unsubscribe of this.socketUnsubscribers) {
      unsubscribe();
    }
    this.socketUnsubscribers = [];
  }
}
