/* 10 Saniye Sonra — fixed-step simulation, independent of the renderer. */
(() => {
  'use strict';

  const HZ = 60, TICKS = HZ * 10, MAX_ECHOES = 24;
  const HALF = 6, HEIGHT = 19, WIDTH = 480, EPS = 1e-6;
  const point = (x,y) => ({x,y});
  const rock = (x,y,w,h=14) => ({x,y,w,h});
  const ground = (x=0,w=WIDTH) => rock(x,238,w,32);
  const ferry = (x,y,w,dx,dy) => ({
    ...rock(x,y,w), moving:true, x0:x, y0:y, dx, dy
  });
  const plate = (x,y,color) => ({x,y,color,active:false});
  const gate = (x,bottom,color,top=bottom-83) =>
    ({x,y:top,w:8,h:bottom-top,color,open:false});
  const spikes = (x,y,w) => ({x,y,w});
  function room(name,en,hint,hintEn,spawn,exit,shard,platforms,plates=[],gates=[],spikes=[]) {
    return {name,en,hint,hintEn,spawn,exit,shard,platforms,plates,gates,spikes,par:plates.length};
  }

  // Platform, beam and spike x coordinates are left edges. A point denotes
  // the centre under the feet, except a shard which is centred in the air.
  const levels = [
    room('İlk Adım','First Steps',
      'Sağa ilerle. Yükseğe zıplamak için tuşu basılı tut. Kristali alıp geçide ulaş.',
      'Move right. Hold jump to go higher. Grab the shard and reach the portal.',
      point(43,238), point(427,177), point(238,185),
      [ground(),rock(162,206,318,32),rock(319,177,161,29)]),

    room('Geçmişten Biri','A Past Self',
      'Soldaki düğmede bekle. Zamanı geri sar ya da 10 saniyenin dolmasını bekle. Kopyan düğmeye basarken sağa git.',
      'Stand on the left switch. Rewind or wait 10 seconds. Head right as your echo holds the switch.',
      point(189,238), point(422,238), point(269,198),
      [ground()], [plate(59,238,0)], [gate(338,238,0,120)]),

    room('Dikenli Yol','Thorn Run',
      'İlk çıkıntıda bir kopya bırak. İkinci turda kenardan zıplayarak dikenleri aş.',
      'Leave an echo on the first ledge. On your next run, leap from its edge over the spikes.',
      point(41,238), point(439,201), point(256,164),
      [ground(),rock(103,203,107,35),rock(380,201,100,37)],
      [plate(150,203,1)], [gate(330,238,1,136)], [spikes(240,238,38)]),

    room('İkiz Kilit','Twin Locks',
      'Her düğme için ayrı bir kopya bırak. İkinci düğmenin üzerindeki kristale zıplamayı unutma.',
      'Leave one echo on each switch. Jump for the shard above the second switch.',
      point(147,238), point(435,238), point(245,157),
      [ground(),rock(0,204,85,34),rock(204,204,78,34)],
      [plate(45,204,0),plate(245,204,1)], [gate(312,238,0,124),gate(374,238,1,124)]),

    room('Akıntı','Drift',
      'Düğmeyi kopyana bırak. Hareketli taşı yakala ve karşı kıyıya yaklaşınca atla.',
      'Let your echo hold the switch. Catch the moving stone and jump as it nears the far bank.',
      point(27,238), point(441,238), point(250,174),
      [ground(0,123),ground(360,120),rock(61,203,62,35),ferry(139,213,78,134,0)],
      [plate(90,203,2)], [gate(391,238,2,125)]),

    room('Zincirleme','Chain Reaction',
      'Önce üstteki düğmede geri sar. Işın söndüğünde aşağı inip dikenlerin ardındaki düğmeye ulaş.',
      'Rewind on the upper switch. Wait for the beam to drop and leap over the spikes to the next switch.',
      point(37,203), point(436,201), point(94,158),
      [ground(),rock(0,203,125,35),rock(383,201,97,37)],
      [plate(95,203,0),plate(292,238,2)], [gate(155,238,0,120),gate(340,238,2,129)],
      [spikes(211,238,35)]),

    room('Dönüş Yolu','The Way Back',
      'Düğmeleri soldan sağa etkinleştir. En yüksek kata ulaştığında bu kez sola koş.',
      'Activate the switches from left to right. Once you reach the upper path, run back to the left.',
      point(42,238), point(46,112), point(326,101),
      [ground(),rock(96,207,109,31),rock(243,174,80),rock(335,143,145),rock(0,112,282)],
      [plate(139,207,1),plate(429,143,2)], [gate(183,112,1,47),gate(106,112,2,47)]),

    room('Üçlü Ritim','Triple Beat',
      'Önce sol alttaki düğme, sonra sağdaki iki düğme. Kopyalarına yetişmeleri için zaman tanı.',
      'Start at the lower left switch, then take the two on the right. Give your echoes time to catch up.',
      point(239,238), point(44,90), point(252,107),
      [ground(),rock(0,90,124),rock(153,123,83),rock(268,158,92),rock(375,196,105,42)],
      [plate(62,238,0),plate(436,196,1),plate(302,158,2)],
      [gate(349,158,0,79),gate(169,123,1,52),gate(101,90,2,31)], [spikes(122,238,38)]),

    room('Asansör','The Lift',
      'İki kıyıda da alt düğmeleri bul. Asansörle sağ üste çık. Son turda asansörden sola atla.',
      'Find both lower switches. Ride the lift to the upper right. On your final run jump left from the lift.',
      point(144,238), point(31,114), point(230,65),
      [ground(0,182),ground(280,200),ferry(193,219,76,0,-119),rock(0,114,173),rock(295,113,185)],
      [plate(46,238,0),plate(426,113,1),plate(417,238,2)],
      [gate(327,113,0,46),gate(132,114,1,51),gate(72,114,2,51)]),

    room('Uçurum','The Divide',
      'Önce kenarlardaki iki adaya git. Ortadaki düğmeye sağ adadan ulaşabilirsin.',
      'Visit the two outer islands first. Reach the centre switch from the island on the right.',
      point(237,238), point(126,124), point(384,151),
      [ground(157,169),rock(0,201,106,69),rock(372,202,108,68),rock(241,155,101,12),rock(92,124,137)],
      [plate(40,201,0),plate(442,202,1),plate(270,155,2)],
      [gate(318,155,0,85),gate(207,124,1,58),gate(164,124,2,58)]),

    room('Dört Yankı','Four Echoes',
      'Önce alt yolu aç. Sağdaki basamaklardan çıkıp son düğmeye yukarıdan yaklaş. Her turda biraz daha ilerle.',
      'Clear the lower path. Climb the steps on the right to approach the last switch from above. Go a little further each run.',
      point(29,238), point(44,103), point(332,123),
      [ground(),rock(369,204,111,34),rock(307,157,66,10),rock(205,137,72),rock(0,103,157)],
      [plate(121,238,0),plate(263,238,1),plate(430,204,2),plate(236,137,3)],
      [gate(155,238,0,160),gate(304,238,1,167),gate(348,157,2,98),gate(112,103,3,40)],
      [spikes(68,238,26),spikes(198,238,34)]),

    room('Son Saniye','The Last Second',
      'İlk geçişte taşın üzerinden yürüyerek sağ alta in. Sonra aynı taştan sağ üste zıpla. Geçit sol üstte.',
      'First walk off the moving stone to the lower right. Next time, jump from it to the upper right. The portal is at the top left.',
      point(38,238), point(41,99), point(97,74),
      [ground(0,178),ground(378,102),rock(83,207,65,31),ferry(190,211,72,108,0),
       rock(380,168,100),rock(243,124,105),rock(0,99,204)],
      [plate(114,207,0),plate(437,238,1),plate(436,168,2),plate(279,124,3)],
      [gate(159,238,0,150),gate(404,168,1,89),gate(326,124,2,66),gate(167,99,3,39)])
  ];

  function reflect(room) {
    for (const point of [room.spawn, room.exit, room.shard, ...room.plates]) point.x = WIDTH - point.x;
    for (const shape of [...room.platforms, ...room.gates, ...room.spikes]) {
      shape.x = WIDTH - shape.x - shape.w;
      if (shape.moving) {
        shape.x0 = shape.x;
        shape.dx = -shape.dx;
      }
    }
    const sides = {sol:'sağ', sağ:'sol', Sol:'Sağ', Sağ:'Sol', left:'right', right:'left', Left:'Right', Right:'Left'};
    room.hint = room.hint.replace(/sağ|sol/gi, side => sides[side]);
    room.hintEn = room.hintEn.replace(/\b(left|right)\b/gi, side => sides[side]);
  }

  function create(index=0, mirror=false) {
    if (!Number.isInteger(index) || !levels[index]) throw new RangeError('Unknown room');
    // A template stays immutable even with several simultaneous game sessions.
    const level = JSON.parse(JSON.stringify(levels[index]));
    if (mirror) reflect(level);
    const {platforms, gates, plates, spawn, exit, shard} = level;
    const movers = platforms.filter(p => p.moving);
    const solids = platforms.concat(gates);
    const hero = {}, ghosts = [], tracks = [];
    const state = {
      level, hero, ghosts, mirror, tick:0, loops:0, won:false, shard:false,
      step, rewind, undo, restart
    };
    let coyote, jumpBuffer, jumpDown, recording;

    const overlapsX = b => hero.x+HALF > b.x+EPS && hero.x-HALF < b.x+b.w-EPS;
    const overlapsY = b => hero.y > b.y+EPS && hero.y-HEIGHT < b.y+b.h-EPS;
    const onPlate = (actor, p) => actor.grounded &&
      Math.abs(actor.x-p.x) <= 13 && Math.abs(actor.y-p.y) < 1;
    const bodyOn = b => Math.abs(hero.y-b.y) < EPS && overlapsX(b);
    const embedded = b => !b.open && overlapsX(b) && overlapsY(b);
    const snapshot = actor => ({
      x:actor.x, y:actor.y, vx:actor.vx, vy:actor.vy, dir:actor.dir, grounded:actor.grounded,
      stride:actor.stride, landing:actor.landing
    });

    function resetLap() {
      state.tick = 0;
      state.loops = tracks.length;
      Object.assign(hero, spawn, {vx:0,vy:0,dir:mirror?-1:1,grounded:true,stride:0,landing:0});
      jumpDown = false;
      jumpBuffer = 0;
      coyote = 6;
      recording = [snapshot(hero)];
      ghosts.length = 0;
      for (const track of tracks) ghosts.push(snapshot(track[0]));
      for (const b of movers) { b.x=b.x0; b.y=b.y0; }
      for (const p of plates) p.active = false;
      for (const b of gates) b.open = false;
      updateSwitches([]);
    }

    function rewind() {
      if (state.won || !state.tick) return [];
      const full = tracks.length >= MAX_ECHOES;
      if (!full) tracks.push(recording);
      resetLap();
      return [full ? 'limit' : 'rewind'];
    }
    function undo() {
      if (state.won || (!tracks.length && !state.tick)) return [];
      tracks.pop();
      resetLap();
      return ['undo'];
    }
    function restart() {
      tracks.length = 0;
      state.won = state.shard = false;
      resetLap();
      return ['restart'];
    }

    function updateSwitches(events) {
      for (const p of plates) {
        const active = onPlate(hero,p) || ghosts.some(g => onPlate(g,p));
        if (active !== p.active) events.push(active ? 'plate' : 'release');
        p.active = active;
      }
      for (const b of gates) {
        // A beam cannot materialise inside the player as an echo steps off.
        b.open = plates.some(p => p.color===b.color && p.active) ||
          (b.open && overlapsX(b) && overlapsY(b));
      }
    }

    function movePlatforms() {
      // 6-second cycle, with breathing room at both ends. Derive position from
      // the loop clock so the ride never drifts relative to a recorded echo.
      const phase = state.tick % 360;
      const part = Math.min(1,Math.max(0,(Math.min(phase,360-phase)-54)/108));
      const u = (1-Math.cos(Math.PI*part))/2;
      for (const b of movers) {
        const x = b.x0 + u*b.dx, y = b.y0 + u*b.dy;
        const standing = hero.grounded && bodyOn(b);
        if (standing) {
          hero.x += x-b.x;
          hero.y = y;
        }
        const oldY = b.y;
        b.x = x; b.y = y;
        if (!standing && overlapsX(b) && overlapsY(b)) {
          if (oldY >= hero.y-EPS) {
            hero.y = y; hero.vy = 0; hero.grounded = true;
          } else if (b.dy) {
            hero.y = y+b.h+HEIGHT; hero.vy = 0;
          } else {
            hero.x = hero.x < x+b.w/2 ? x-HALF : x+b.w+HALF;
          }
        }
      }
    }

    function step(input={}) {
      if (state.won) return [];
      const events = [];
      ++state.tick;
      for (let i=0;i<tracks.length;i++) {
        const track = tracks[i], target = ghosts[i];
        if (state.tick < track.length) Object.assign(target,track[state.tick]);
        else target.vx = target.vy = target.landing = 0;
      }
      movePlatforms();
      updateSwitches(events);
      // If a ferry closes a gap narrower than the body, pushing the hero
      // through the far wall would teleport them to the other shoreline.
      if (movers.length && solids.some(embedded)) {
        resetLap();
        return ['death'];
      }
      if (hero.landing) hero.landing--;

      const move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      const change = move*2.65 - hero.vx, accel = move ? .56 : .8;
      hero.vx += Math.max(-accel,Math.min(accel,change));
      if (move) hero.dir = move;
      if (input.jump && !jumpDown) jumpBuffer = 8;
      jumpDown = !!input.jump;
      if (jumpBuffer > 0 && (hero.grounded || coyote > 0)) {
        jumpBuffer = coyote = 0;
        hero.landing = 0;
        hero.vy = -5.65;
        hero.grounded = false;
        events.push('jump');
      }
      if (jumpBuffer > 0) jumpBuffer--;
      if (!jumpDown && hero.vy < -2.6) hero.vy = -2.6;
      const grounded = hero.grounded;

      hero.x += hero.vx;
      if (hero.x < HALF || hero.x > WIDTH-HALF) {
        hero.x = Math.max(HALF,Math.min(WIDTH-HALF,hero.x));
        hero.vx = 0;
      }
      for (const b of solids) {
        if (b.open || !overlapsX(b) || !overlapsY(b)) continue;
        hero.x = hero.vx > 0 ? b.x-HALF : b.x+b.w+HALF;
        hero.vx = 0;
      }
      hero.grounded = false;
      hero.vy = Math.min(8,hero.vy+.295);
      hero.y += hero.vy;
      for (const b of solids) {
        if (b.open || !overlapsX(b) || !overlapsY(b)) continue;
        if (hero.vy > 0) {
          hero.y = b.y;
          hero.grounded = true;
          if (!grounded && hero.vy > 1.8) {
            hero.landing = 7;
            events.push('land');
          }
        } else {
          hero.y = b.y+b.h+HEIGHT;
        }
        hero.vy = 0;
      }
      if (hero.grounded) {
        coyote = 6;
        hero.stride = (hero.stride + Math.abs(hero.vx)) % 36;
      }
      else if (coyote > 0) coyote--;
      if (hero.y > 288 || level.spikes.some(s =>
        hero.x+HALF > s.x+2 && hero.x-HALF < s.x+s.w-2 &&
        hero.y > s.y-7 && hero.y-HEIGHT < s.y)) {
        resetLap();
        return ['death'];
      }
      updateSwitches(events);
      if (!state.shard && Math.abs(hero.x-shard.x) <= 12 &&
          hero.y >= shard.y-6 && hero.y-HEIGHT <= shard.y+6) {
        state.shard = true;
        events.push('shard');
      }
      if ((!mirror || state.shard) && Math.abs(hero.x-exit.x) <= 12 && hero.y >= exit.y-25 && hero.y <= exit.y+4) {
        state.won = true;
        events.push('win');
      } else {
        recording.push(snapshot(hero));
        if (state.tick === TICKS) events.push(...rewind());
      }
      return events;
    }
    resetLap();
    return state;
  }

  globalThis.EchoEngine = {levels, create, HZ, TICKS, MAX_ECHOES};
})();
