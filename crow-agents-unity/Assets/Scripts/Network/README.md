# Crow Agents — Network skeleton (SDK-free)

Governed by GDD 2.0 §3 (modes), §7 (online/network), §8 (accounts), §14 (shared
architecture), §17 P3 Online Foundation / P4 Online Alpha. **No SDK, no account,
no paid service is added by this folder.** Gameplay depends only on the
interfaces; exactly one adapter is chosen later (see parent report).

| File | GDD | Contents |
|---|---|---|
| `NetTypes.cs` | §3.2/§3.3/§8 | ids, engine-free vector, `ParticipantKind` bot labelling, playlists, `MatchConfig` (8 cap target), reconnect token |
| `Messages.cs` | §7.1/§14 | input commands only (no client-asserted state), authoritative snapshots, session events |
| `Interfaces.cs` | §3.2/§17 P3–P4 | `INetworkSession`, `IMatchmaking` (Quick Match), `IPrivateRoom` (invite codes) |
| `ReconnectStateMachine.cs` | §7.2 | drop → backoff retry → resync → restored / expired, injected clock |
| `AntiCheatValidation.cs` | §7.3/§10 | server hooks: fire rate, ammo, range/aim cone, movement speed/plausibility, replay + rate limit |
| `BotFill.cs` | §3.2/§6/§7.2 | fill only where playlist allows, always `[BOT]`-labelled, never ranked, leaver replacement policy |
| `LocalLoopbackSession.cs` | §14/§17 P3 | in-process authoritative room + hub: 2+ client prototype at zero cost |
| `LoopbackDebugRoom.cs` | §3.2/§7/§17 P3 | runnable debug-room driver: create room + invite code, join by code, 20 Hz authoritative tick, command helpers, snapshot interpolation sampling, drop/reconnect |

Presentation wiring: `Presentation/LoopbackLobby.cs` implements the lobby UI
contract over the driver (Bootstrap injects it into the Online lobby) and
`LoopbackSnapshotRenderer` draws debug markers from interpolated snapshots.
The UI labels this **local debug — not connected online** at all times;
it is not a real online match and must never be presented as one.

## 2-client prototype (offline, today)

```csharp
var room = new LoopbackDebugRoom();
string code = room.CreatePrivateRoom("sunny_rooftop", "You");
room.JoinByCode(code);                    // simulated 2nd client joins BY CODE
room.SnapshotReceived += s => { /* render room.SampleInterpolatedPositions() */ };
room.SetReady(LoopbackClientRole.Host, true);
room.StartMatch();                        // bots fill (labelled) on first tick
room.Advance(Time.deltaTime);             // every frame; sim steps at 20 Hz
room.SubmitMove(LoopbackClientRole.Host, new NetVector3(0, 0, 1));
room.SimulateGuestDrop();                 // slot held, state = Reconnecting
await room.ReconnectGuestAsync();         // within 60 s window, full snapshot re-sync
```

## Rules that must survive the real adapter

1. Server-authoritative for public/competitive (§7.1): ammo, hits, results, movement validation.
2. Bots are labelled everywhere (`ParticipantInfo.DisplayLabel`), never disguised (§3.2).
3. No client clock/economy/result is trusted (§7.3); violations are recorded, not auto-banned on one anomaly.
4. Host leaving a private room needs dedicated/hosted server or proven host migration (§7.2) — not assumed.
5. Offline needs no account/server (§3.1/§8); online identity/cloud save is a separate P3/P6 service (§8).
