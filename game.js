(() => {
  'use strict';

  const SAVE_KEY = 'the-last-mercy-save-v1';
  const initialState = () => ({
    node: 'opening', day: 0, insight: 0, level: 1, suspicion: 1, reputation: 2,
    bond: 0, proof: false, clue: false, headFound: false, stabilized: false,
    secretKnown: false, active: null, ending: null, log: [], flags: {},
    seed: Math.floor(Math.random() * 0xffffffff), run: 1, weather: null,
    route: null, roster: null, encounterHistory: [], triggerSince: {},
  });
  let state = loadState();
  let toastTimer;
  let audioContext = null;
  let audioNodes = [];
  const $ = (id) => document.getElementById(id);

  const scenes = {
    opening: {
      day: 0, chapter: 'THE BODY WITHOUT A NAME', location: 'THE NORTH ROAD', symbol: '✳', kicker: 'PROLOGUE <span>•</span> THE GREY MARCH',
      title: 'The dead are not<br>supposed to answer.',
      copy: `<p>The old road ends at a broken carriage. Three women stand around a body with its head taken cleanly away. A rain-dark cloak hides the dead woman’s face that is no longer there. Someone has put a copper coin on her tongue’s empty place.</p><p><strong>Isolde</strong>, a young Concord scholar, kneels beside her. “Ilyra found something in the old records. The Choir took her head so no one could ask what she saw.” Behind Isolde, a bound raider, a hospice keeper, and an Iron Court envoy wait beneath watchful bows.</p><p>You feel the stillness in the body. The thing you can do has no name here. No one knows if it is real.</p>`,
      aside: 'At level I, one living human life buys a week of motion. A missing head is not restored by the gift. Find it and stabilize the body before the week ends—or the soul cannot return.',
      choices: [
        { title: 'Spend a life. Call Ilyra back.', detail: 'The body will move for seven days. The soul will decide whether to return.', next: 'sacrifice', key: '01', tone: 'danger' },
        { title: 'Make no promise. Follow the Concord record.', detail: 'Keep your power hidden and learn why Ilyra was killed.', next: 'road', key: '02', effect: (s) => { s.flags.concord = true; s.bond += 1; addLog('You promised Isolde you would search for Ilyra’s missing head.'); } },
        { title: 'Take the Iron Court’s silver and walk away.', detail: 'A deal buys safe passage. The Court expects to collect later.', next: 'road', key: '03', effect: (s) => { s.flags.court = true; s.reputation += 1; s.suspicion += 1; addLog('The Iron Court paid for your silence—and marked you as its debtor.'); } },
      ],
    },
    sacrifice: {
      day: 0, chapter: 'THE PRICE OF A WEEK', location: 'THE NORTH ROAD', symbol: '◉', kicker: 'THE LAST MERCY <span>•</span> LEVEL I',
      title: 'A life for the motion<br>of another.',
      copy: `<p>“You can’t mean to—” Isolde begins. Then Ilyra’s fingers twitch against the dirt. The gift is real. The people watching only know that the dead woman moved.</p><p>The life you take will not make Ilyra whole. It will leave a trace: a habit, an aptitude, a quality of the life spent. The body still has no head. It will need blood stopped, bones set, and the missing piece found before the borrowed week is over.</p>`,
      aside: 'A sacrifice is not an abstract resource. Each choice ends one named life. Their echo shapes Ilyra’s starting attributes; it does not heal her.',
      choices: [
        { title: 'Take Nela, the condemned raider.', detail: 'Forced. A narrow, violent life leaves a strong arm: MIGHT +2 · WIT +0 · WILL +0.', key: '01', sacrifice: { name: 'Nela Voss', echo: 'A hard, narrow echo', stats: ['MIGHT 2', 'WIT 0', 'WILL 0'], quality: 1, bond: 0 } },
        { title: 'Accept Edda’s willing offer.', detail: 'Voluntary. Years of keeping others alive leave steady hands: MIGHT +0 · WIT +1 · WILL +2.', key: '02', sacrifice: { name: 'Edda Pell', echo: 'A generous, steady echo', stats: ['MIGHT 0', 'WIT 1', 'WILL 2'], quality: 2, bond: 1 } },
        { title: 'Execute the Iron Court envoy.', detail: 'Taken by force. A life of command leaves a commanding presence: MIGHT +1 · WIT +2 · WILL +2.', key: '03', sacrifice: { name: 'Veyra Holt', echo: 'A forceful, practiced echo', stats: ['MIGHT 1', 'WIT 2', 'WILL 2'], quality: 3, bond: 0, suspicion: 2 } },
      ],
    },
    road: {
      day: 1, chapter: 'A ROAD FULL OF WITNESSES', location: 'THE NORTH ROAD', symbol: '⌖', kicker: 'DAY 01 <span>•</span> AFTER THE RAIN',
      title: 'Everyone saw<br>something different.',
      copy: `<p>By morning, the carriage is a black shape against the grey grass. Isolde has stayed. So has <strong>Maelin</strong>, an elven copyist with silver hair cut blunt at the jaw. She believes the Choir’s accusation: humanity hid the cause of the curse that stopped men from being born.</p><p>“Our elders used to work beside yours,” Maelin says. “Now the Concord is three old women and a locked archive. If Ilyra found anything, they’ll burn it before they admit it.”</p><p>The missing head left no clean trail. The dead—or the woman moving in your borrowed week—cannot tell you where it went.</p>`,
      choices: [
        { title: 'Search the carriage for Ilyra’s field notes.', detail: 'Look for a record before the factions clear the road.', key: '01', effect: (s) => { s.clue = true; s.insight += 1; s.proof = true; addLog('Ilyra’s field notes name the Choir’s ossuary as a place where evidence disappears. +1 insight.'); } },
        { title: 'Follow the copper dust on the wheel ruts.', detail: 'A risky trail toward the old elven quarter.', key: '02', effect: (s) => { s.clue = true; s.suspicion += 1; addLog('Copper dust leads toward the old elven quarter. Someone noticed you following it.'); } },
        { title: 'Ask Maelin to search with you.', detail: 'Trust an elf who may still believe the worst of you.', key: '03', effect: (s) => { s.bond += 1; s.flags.maelin = true; s.clue = true; addLog('Maelin agrees to help. She does not trust you yet, but she trusts the evidence.'); } },
      ],
    },
    petitioner: {
      day: 2, chapter: 'THE PETITIONER', location: 'CONCORD WAYSTATION', symbol: '⌁', kicker: 'DAY 02 <span>•</span> A REQUEST WITHOUT HOPE',
      title: 'The living ask<br>for what you can’t promise.',
      copy: `<p>A girl named <strong>Rill</strong> has walked two days to find Ilyra. She is the dead scholar’s apprentice, not her kin. She brings a little tin of salve and a question she knows better than to ask.</p><p>If Ilyra is walking, Rill watches the door rather than her. <em>“Does she know me?”</em></p><p>The borrowed body has a broken ribcage and a mortal wound beneath the coat. It does not feel pain. It still needs care. The week is passing whether anyone believes in the gift or not.</p>`,
      choices: [
        { title: 'Use what medicine you have to stabilize her.', detail: 'Stop the bleeding. Set what can be set. No wound vanishes.', key: '01', effect: (s) => { if (s.active) { s.stabilized = true; s.bond += 1; addLog('You stabilized Ilyra’s mortal injuries. Her body remains damaged, but the fatal bleeding is controlled.'); } else { s.reputation += 1; s.flags.medical = true; addLog('You helped Rill tend the dead. It cannot restore Ilyra, but the Concord remembers the kindness.'); } } },
        { title: 'Ask Rill what Ilyra was trying to prove.', detail: 'Build a record that could survive an accusation.', key: '02', effect: (s) => { s.proof = true; s.insight += 1; addLog('Rill remembers Ilyra’s theory: the curse and agelessness began in the same year. +1 insight.'); } },
        { title: 'Promise only what you can give: the truth.', detail: 'Earn Rill’s trust; learn the detail she has kept back.', key: '03', effect: (s) => { s.bond += 1; s.flags.rill = true; s.proof = true; addLog('Rill gives you Ilyra’s private cipher. Her trust is not the same as forgiveness.'); } },
      ],
    },
    archive: {
      day: 3, chapter: 'THE OSSUARY OF NAMES', location: 'OLD ELVEN QUARTER', symbol: '♢', kicker: 'DAY 03 <span>•</span> BELOW THE ROOTS',
      title: 'The missing piece<br>has a keeper.',
      copy: `<p>In the old quarter, the Ashen Choir has made a shrine of a buried archive. Its radical preachers teach that humans cursed the world, then erased the men who could confess. Most elves once sought a cure with humanity. Fewer come to the Concord every year.</p><p>Maelin finds the ossuary door behind a wall of names. The head is inside. Bringing it back will not mend the neck or undo the killing. It will make a soul’s return possible at all.</p>`,
      choices: [
        { title: 'Enter the ossuary and recover Ilyra’s head.', detail: () => state.clue ? 'The field notes identify a service entrance. Quietly retrieve the head.' : 'Go in blind. The Choir will know someone has crossed its threshold.', key: '01', effect: (s) => { s.headFound = true; if (!s.clue) s.suspicion += 2; else s.reputation += 1; addLog(s.clue ? 'You recovered Ilyra’s head through a service passage.' : 'You forced your way into the ossuary and recovered Ilyra’s head. The Choir knows.'); } },
        { title: 'Trade the Concord’s copy for safe passage.', detail: 'The Choir will return the head if the evidence disappears.', key: '02', effect: (s) => { s.headFound = true; s.flags.choirDeal = true; s.proof = false; s.suspicion += 1; addLog('You traded away the copy. The Choir returned Ilyra’s head, and called the exchange proof of human guilt.'); } },
        { title: 'Leave the ossuary untouched and copy its inscriptions.', detail: 'Gain insight, but the missing head stays beyond reach.', key: '03', effect: (s) => { s.insight += 2; s.proof = true; addLog('You copied the oldest inscriptions. The curse predates the Choir’s accusation. +2 insight.'); } },
      ],
    },
    choir: {
      day: 4, chapter: 'THE ASHEN CHOIR', location: 'THE ROOT-CHAPEL', symbol: '⟁', kicker: 'DAY 04 <span>•</span> THE ACCUSATION',
      title: 'An old hatred<br>finds a new face.',
      copy: `<p>Maelin’s aunt, <strong>Vey Sorn</strong>, leads the Choir delegation. An elf who has watched generations pass without ageing, she speaks with the certainty of someone who has outlived every argument.</p><p>“The humans took our sons,” Vey says. “Now they arrive with a stranger who makes corpses walk. You expect us not to see the connection?” Behind her, a dozen bows rise. Some of the elves look ashamed. None lower a weapon.</p><p>Isolde asks you not to hand Ilyra’s findings to either faction. They both want your power. One offers a treaty. The other has already brought chains.</p>`,
      choices: [
        { title: 'Stand between Vey and the Concord.', detail: 'Protect the few remaining cure-seekers. The Choir will remember.', key: '01', effect: (s) => { s.bond += 1; s.suspicion += 1; s.flags.defended = true; addLog('You defended the Concord from the Choir. Isolde and Maelin saw you choose a side.'); } },
        { title: 'Show the inscriptions: the curse is older than their feud.', detail: 'Evidence may quiet a room. It will not heal a century.', key: '02', effect: (s) => { s.proof = true; s.insight += 1; s.reputation += 1; addLog('The Choir saw evidence older than its accusation. Some listened. The hardliners called it another human forgery. +1 insight.'); } },
        { title: 'Accept the Choir’s protection—for a price.', detail: 'Trade future access to your power for safe passage now.', key: '03', effect: (s) => { s.flags.choirDeal = true; s.suspicion += 1; s.reputation -= 1; addLog('You accepted the Choir’s protection. Their promise begins with a claim on your next miracle.'); } },
      ],
    },
    threshold: {
      day: 5, chapter: 'THE NAME YOU WERE GIVEN', location: 'CONCORD WAYSTATION', symbol: '✦', kicker: 'DAY 05 <span>•</span> AFTER MIDNIGHT',
      title: 'A secret can be true<br>and still be useless.',
      copy: `<p>Near midnight, Maelin finds you alone. The room is quiet enough to hear the ageless building settle. She asks what you remember of childhood. You remember a different name, a body the world would not understand, and a lifetime folded away behind the face everyone sees.</p><p>There are no men in the records anyone trusts. The world has no language for your truth. If you tell Maelin, she may believe you. If she tells the others, they will hear a story and dismiss it. Belief will belong to her alone.</p><p>${state.active ? 'In the next room, Ilyra’s moving body is still a body: damaged, cold, and waiting for the missing part.' : 'In the next room, Rill keeps watch beside a body the world has already decided to forget.'}</p>`,
      choices: [
        { title: 'Tell Maelin the truth about who you are.', detail: 'She may believe you. Her testimony will not convince anyone else.', key: '01', effect: (s) => { s.secretKnown = true; s.bond += 1; s.flags.maelin = true; addLog('You told Maelin you were born male. She believes you. When she tells another woman, that woman dismisses it as a delusion. Maelin’s belief is hers alone.'); } },
        { title: 'Stay with Ilyra and tell her what the gift cost.', detail: 'The puppet cannot answer. Your honesty may still matter to the soul.', key: '02', effect: (s) => { if (s.active) s.bond += 2; else s.bond += 1; s.flags.spokeToIlyra = true; addLog('You told Ilyra what the borrowed week cost. The body followed your voice. Nothing answered from behind its eyes.'); } },
        { title: 'Keep the secret. Ask Maelin about the old cure.', detail: 'Her family once worked with humans before blame replaced hope.', key: '03', effect: (s) => { s.proof = true; s.insight += 1; s.bond += 1; addLog('Maelin shares her family’s last Concord notes. They found one cause for both absences, but not its source. +1 insight.'); } },
      ],
    },
    lastnight: {
      day: 6, chapter: 'THE LAST NIGHT', location: 'CONCORD WAYSTATION', symbol: '◌', kicker: 'DAY 06 <span>•</span> ONE NIGHT LEFT',
      title: 'Tomorrow, the body<br>will stop pretending.',
      copy: `<p>Rain taps the shutters. The Concord has gathered everything it could find: a surgeon’s thread, a half-burned record, the name of the woman who carried Ilyra’s head. Nothing is enough to make this clean.</p><p>${state.active ? `Ilyra has ${Math.max(1, 7 - (6 - state.active.startDay))} day${Math.max(1, 7 - (6 - state.active.startDay)) === 1 ? '' : 's'} left in the borrowed week. The body’s condition is ${state.stabilized ? 'stable enough to endure, not healed' : 'still fatally compromised'}.` : 'Rill asks whether hope can be useful when the answer comes too late.'}</p><p>The factions have sent their final offers. Each is a different way of owning the future.</p>`,
      choices: [
        { title: 'Spend the night stabilizing Ilyra’s body.', detail: 'Set the bones and control what can still be controlled.', key: '01', effect: (s) => { if (s.active) { s.stabilized = true; s.bond += 1; addLog('You spent the night stabilizing Ilyra. The wounds remain; the body may survive the tether.'); } else { s.flags.medical = true; s.reputation += 1; addLog('You helped the Concord prepare for whatever morning brings.'); } } },
        { title: 'Put the surviving evidence in Isolde’s hands.', detail: 'A truth shared may outlive the people who found it.', key: '02', effect: (s) => { s.proof = true; s.reputation += 1; addLog('Isolde copied the evidence to three ledgers. No faction can erase every copy.'); } },
        { title: 'Take a faction’s offer before dawn.', detail: 'Secure a future at the cost of being someone’s answer.', key: '03', effect: (s) => { s.flags.deal = true; s.suspicion += 1; s.reputation -= 1; addLog('You took a faction’s protection. A place to sleep is not the same as freedom.'); } },
      ],
    },
    verdict: {
      day: 7, chapter: 'THE SEVENTH DAY', location: 'THE NORTH ROAD', symbol: '◉', kicker: 'DAY 07 <span>•</span> THE BORROWED WEEK ENDS',
      title: 'The week runs out.<br>The choice is hers.',
      copy: `<p>At dawn, Ilyra’s borrowed body turns toward you. The puppet has followed your voice for seven days. Now the tether loosens. A soul can return to a living body—but not to one without its head, and not to a body that cannot hold it.</p><p>You cannot command the soul to come back. You can only tell the truth, open the way, and accept the answer. If the body fails, what remains will be a new person born from the empty shell: loyal to you, without Ilyra’s soul.</p><p id="verdictAssessment"></p>`,
      choices: [],
    },
    ending: {
      day: 7, chapter: 'AFTER THE MERCY', location: 'THE GREY MARCH', symbol: '✳', kicker: 'EPILOGUE <span>•</span> THE WORLD CONTINUES',
      title: 'Nothing is made<br>whole by a miracle.',
      copy: '', choices: [],
    },
  };

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (saved && saved.node && scenes[saved.node]) return { ...initialState(), ...saved, flags: saved.flags || {}, log: saved.log || [] };
    } catch (e) { /* Start clean if storage is unavailable or malformed. */ }
    return initialState();
  }
  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); $('saveLabel').textContent = 'SAVED JUST NOW'; }
    catch (e) { $('saveLabel').textContent = 'SAVE UNAVAILABLE'; }
  }
  function addLog(text) { state.log.unshift({ day: state.day, text }); state.log = state.log.slice(0, 40); }
  function go(node) { state.node = node; state.day = scenes[node].day; save(); render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function updateNodeHtml(scene) {
    const title = typeof scene.title === 'function' ? scene.title(state) : scene.title;
    const copy = typeof scene.copy === 'function' ? scene.copy(state) : scene.copy;
    $('chapterName').textContent = scene.chapter;
    $('chapterCount').textContent = scene.day === 0 ? 'PROLOGUE' : `${String(scene.day).padStart(2, '0')} / 07`;
    $('dayLabel').textContent = scene.day === 0 ? 'PROLOGUE' : `DAY ${String(scene.day).padStart(2, '0')}`;
    $('locationLabel').textContent = scene.location;
    $('sceneKicker').innerHTML = scene.kicker;
    $('sceneTitle').innerHTML = title;
    $('storyCopy').innerHTML = copy;
    $('artSymbol').textContent = scene.symbol;
    $('sceneAside').textContent = scene.aside || '';
    $('sceneAside').classList.toggle('show', !!scene.aside);
    $('consequenceHint').textContent = scene.day === 7 ? 'THE SOUL CHOOSES. YOU LIVE WITH THE ANSWER.' : 'YOUR CHOICES SHAPE WHAT SURVIVES.';
    $('choiceCount').textContent = scene.choices.length ? `${scene.choices.length} PATHS` : '';
    $('travelLabel').textContent = scene.day >= 5 ? 'RAIN ON THE GREY MARCH' : scene.day === 0 ? 'THE ROAD IS WATCHING' : 'WIND FROM THE WEST';
    renderChoices(scene);
  }
  function renderChoices(scene) {
    const box = $('choiceList'); box.innerHTML = '';
    const choices = typeof scene.getChoices === 'function' ? scene.getChoices(state) : scene.choices;
    choices.forEach((choice, index) => {
      const button = document.createElement('button'); button.className = 'choice-button';
      const detail = typeof choice.detail === 'function' ? choice.detail(state) : choice.detail;
      button.innerHTML = `<span class="choice-number">${choice.key || String(index + 1).padStart(2, '0')}</span><span class="choice-copy"><b>${choice.title}</b><small>${detail || ''}</small></span><span class="choice-arrow">›</span>`;
      button.addEventListener('click', () => selectChoice(choice)); box.appendChild(button);
    });
  }
  function selectChoice(choice) {
    if (choice.sacrifice) {
      if (state.active) return notify('Only one vessel can be held at a time.');
      const offer = choice.sacrifice;
      state.active = { name: 'Ilyra Vey', donor: offer.name, echo: offer.echo, stats: offer.stats, quality: offer.quality, startDay: 0, duration: 7, forcedPawn: false };
      state.suspicion += offer.suspicion || 0;
      state.bond += offer.bond || 0;
      state.flags.revived = true;
      addLog(`${offer.name} died to give Ilyra one borrowed week. ${offer.echo} shapes Ilyra’s starting attributes.`);
      go('road'); return;
    }
    if (choice.effect) choice.effect(state);
    if (choice.end) { resolveEnding(choice.end); return; }
    if (choice.next) { go(choice.next); return; }
    if (choice.action === 'wait') { state.day = 7; state.node = 'verdict'; render(); save(); return; }
  }
  function availableUpgrades() {
    return [
      { level: 2, cost: 2, name: 'The Longer Mercy', icon: '◷', description: 'Future vessels may hold for fourteen days instead of seven. A longer tether gives the living more time to find the missing pieces.' },
      { level: 3, cost: 3, name: 'A Second Vessel', icon: '◉', description: 'Hold two revived bodies at once. The dead will still need their own sacrifices, care, and consent.' },
      { level: 4, cost: 4, name: 'The Unpaid Passage', icon: '◇', description: 'Future revivals may be paid with five insight instead of a human life. The resulting echo is faint and grants no bonus attributes.' },
    ];
  }
  function openUpgrades() {
    $('modalEyebrow').textContent = 'POWER PROGRESSION';
    const upgrades = availableUpgrades();
    $('modalBody').innerHTML = `<h2>The gift can change.</h2><p>Insight comes from surviving records and the people who trusted you. An upgrade changes future acts of the Last Mercy; a tether already cast keeps the terms it began with.</p><div id="upgradeList"></div>`;
    const list = $('upgradeList');
    upgrades.forEach((up) => {
      const bought = state.level >= up.level;
      const available = state.level === up.level - 1 && state.insight >= up.cost;
      const row = document.createElement('div'); row.className = 'upgrade-option';
      row.innerHTML = `<span class="upgrade-icon">${up.icon}</span><div><h3>LEVEL ${up.level} · ${up.name}</h3><p>${up.description}</p></div><button ${bought || !available ? 'disabled' : ''}>${bought ? 'LEARNED' : `LEARN · ${up.cost} INSIGHT`}</button>`;
      const btn = row.querySelector('button');
      btn.addEventListener('click', () => { if (!available) return; state.insight -= up.cost; state.level = up.level; addLog(`You improved the Last Mercy: ${up.name}.`); save(); updatePower(); notify(`${up.name} learned.`); openUpgrades(); });
      list.appendChild(row);
    });
    $('modal').showModal();
  }
  function resolveEnding(mode) {
    if (!state.active) {
      state.ending = 'unrevived';
      addLog(mode === 'open' ? 'You let the dead rest. There was no tether, only the question of what you would do next.' : 'You kept your power hidden. The world still needs an answer.');
    } else {
      const viable = state.headFound && state.stabilized;
      const score = state.bond + (state.proof ? 1 : 0) + (state.active.quality >= 2 ? 1 : 0);
      const returned = mode === 'open' && viable && score >= 3;
      if (returned) {
        state.ending = 'returned';
        addLog('Ilyra’s soul chose to return. Her injuries remain; she will live with what the body lost, and with the life spent to call her back.');
      } else {
        state.ending = mode === 'bind' ? 'pawn' : 'ghoul';
        const reason = !state.headFound ? 'The head was never recovered.' : !state.stabilized ? 'The body was too damaged to hold the soul.' : mode === 'bind' ? 'You chose the pawn over Ilyra’s answer.' : 'Ilyra’s soul did not choose to return.';
        addLog(`${reason} The empty body became a new person, loyal to you, without Ilyra’s soul.`);
      }
    }
    state.node = 'ending'; state.day = 7; save(); render();
  }
  function buildVerdict() {
    const assessment = $('verdictAssessment');
    if (assessment) {
      if (!state.active) assessment.innerHTML = 'You never used the gift. Ilyra remains dead. The Concord’s evidence is small, but it can still be carried forward.';
      else assessment.innerHTML = `The missing head is <strong>${state.headFound ? 'recovered' : 'still lost'}</strong>. Her fatal injuries are <strong>${state.stabilized ? 'stabilized, not healed' : 'unstabilized'}</strong>. The soul’s answer is not yours to predict.`;
    }
    const scene = scenes.verdict; scene.choices = [];
    if (!state.active) {
      scene.choices = [
        { title: 'Carry the evidence to the last Concord table.', detail: 'The search for a cure will continue, though the world is tired of waiting.', key: '01', end: 'open' },
        { title: 'Keep your power and identity buried.', detail: 'Survive first. The truth can wait another year.', key: '02', end: 'hide' },
      ];
    } else {
      scene.choices = [
        { title: 'Tell Ilyra the truth. Open the way and let her choose.', detail: 'She may return to a damaged body—or refuse the life spent for her.', key: '01', end: 'open' },
        { title: 'Bind the husk. Make a loyal pawn of what remains.', detail: 'The new person will obey you. Ilyra’s soul will not return.', key: '02', end: 'bind' },
      ];
    }
  }
  function renderEnding() {
    const title = $('sceneTitle'); const copy = $('storyCopy'); const art = $('artSymbol');
    const e = state.ending;
    const epilogues = {
      returned: { title: 'She chose to<br>come back.', symbol: '✦', text: `<p>Ilyra’s breath comes ragged. The wound is closed enough to live, not enough to forget. She sees the empty place where her head was, the blood under your nails, and the face of the woman who paid for her week.</p><p>“I remember being alone,” she says. “I remember you giving me a choice.” She does not call it forgiveness.</p><p>The Concord copies her notes. The Choir calls the return a human trick. Maelin stands beside you; when she tells another woman who you are, the other woman laughs. Maelin believes what she knows.</p><p><strong>The cure is still missing. One person is not a solution. But a witness is harder to erase.</strong></p>` },
      ghoul: { title: 'The soul did not<br>come home.', symbol: '⌁', text: `<p>The body stops following your voice. Something new opens its eyes inside it: a person made from the shell and the echo of a life spent. It has no memory of Ilyra. It knows your name, and it is loyal to you.</p><p>If you recovered the head and stabilized the wounds, the soul chose not to return. If you did not, the body could not hold it. Either way, the result is not Ilyra. The new person asks what they should be called.</p><p>The sacrifice still happened. The factions still saw the dead move. The mercy did not give anyone back what was lost.</p><p><strong>Somewhere beyond the road, the old cure remains a rumor.</strong></p>` },
      pawn: { title: 'A new person<br>opens empty eyes.', symbol: '◉', text: `<p>You close the way before Ilyra can answer. The body stops. Then something new looks out from the shell, shaped by the sacrifice and the week of obedience. It has no soul-memory of Ilyra. It is loyal because you made it so.</p><p>It asks for a name. The question is yours to answer, but the life is now its own in every way you have not taken from it.</p><p><strong>The factions witnessed a miracle. They will come looking for the hand that performed it.</strong></p>` },
      unrevived: { title: 'No miracle came.<br>The search goes on.', symbol: '✳', text: `<p>Ilyra remains dead. Her missing head is either found or lost to the Choir, but nothing in the road answers your call. The Concord keeps its notes. The factions keep their suspicions.</p><p>You have not spent a life. You have not proven the power is real. The world remains cruel enough without your help.</p><p><strong>Somewhere beyond the road, the old cure remains a rumor.</strong></p>` },
      hide: { title: 'A secret kept<br>is a secret unpaid.', symbol: '✦', text: `<p>You leave the road before the factions can decide what you are. Maelin keeps the evidence. Isolde keeps asking questions. Neither knows where to find you.</p><p>The world’s old wounds stay open: ageless women, no men, a fading search for the cause. You have time. Whether you have the will to return is another question.</p><p><strong>The story is not over. You have only chosen where to leave it.</strong></p>` },
    };
    const result = epilogues[e] || epilogues.unrevived;
    $('sceneKicker').innerHTML = 'EPILOGUE <span>•</span> THE LONG QUIET';
    title.innerHTML = result.title; copy.innerHTML = result.text; art.textContent = result.symbol;
    $('sceneAside').classList.remove('show'); $('consequenceHint').textContent = 'YOUR STORY IS SAVED ON THIS DEVICE.'; $('choiceList').innerHTML = '';
    const button = document.createElement('button'); button.className = 'choice-button';
    button.innerHTML = '<span class="choice-number">↺</span><span class="choice-copy"><b>Begin again.</b><small>Try another bargain. The world will remember nothing, but you will.</small></span><span class="choice-arrow">›</span>';
    button.addEventListener('click', restart); $('choiceList').appendChild(button); $('choiceCount').textContent = 'THE END';
    $('dayLabel').textContent = 'EPILOGUE'; $('chapterName').textContent = 'AFTER THE MERCY'; $('chapterCount').textContent = 'EPILOGUE'; $('locationLabel').textContent = 'THE GREY MARCH';
  }
  function render() {
    if (state.node === 'verdict') buildVerdict();
    if (state.node === 'ending') { renderEnding(); updatePower(); updateRevival(); updateStats(); return; }
    const scene = scenes[state.node] || scenes.opening;
    updateNodeHtml(scene); updatePower(); updateRevival(); updateStats();
  }
  function updatePower() {
    const current = state.level;
    const labels = { 1: 'LEVEL I · THE BORROWED WEEK', 2: 'LEVEL II · THE LONGER MERCY', 3: 'LEVEL III · A SECOND VESSEL', 4: 'LEVEL IV · THE UNPAID PASSAGE' };
    $('powerLevel').textContent = labels[current] || labels[1];
    $('powerMeterFill').style.width = `${Math.min(100, 25 + (current - 1) * 25)}%`;
    $('slotsLabel').textContent = `${state.active ? 1 : 0} / ${current >= 3 ? 2 : 1}`;
    $('insightLabel').textContent = state.insight;
    const next = availableUpgrades().find((u) => u.level === current + 1);
    $('upgradeCost').textContent = next ? `${next.cost} INSIGHT` : 'MAX';
    $('upgradeButton').disabled = !next || state.insight < next.cost;
  }
  function updateRevival() {
    const empty = $('revivalPanel'), active = $('revivalActive');
    if (!state.active) { empty.classList.remove('hidden'); active.classList.add('hidden'); $('slotsLabel').textContent = `0 / ${state.level >= 3 ? 2 : 1}`; return; }
    empty.classList.add('hidden'); active.classList.remove('hidden');
    const elapsed = Math.max(0, state.day - state.active.startDay);
    const left = Math.max(0, state.active.duration - elapsed);
    const pct = Math.max(0, left / state.active.duration * 100);
    active.innerHTML = `<div class="revival-name">${state.active.name}</div><div class="revival-state">PUPPET · SOUL ABSENT</div><div class="revival-detail">Life spent: ${state.active.donor}<br>${state.active.echo}</div><div class="revival-clock"><span>WEEK ${left === 0 ? 'ENDS NOW' : `${left} DAY${left === 1 ? '' : 'S'} LEFT`}</span><span>${elapsed} / ${state.active.duration}</span></div><div class="clock-bar"><span style="width:${pct}%"></span></div><div class="revival-stats">${state.active.stats.map((x) => `<span>${x}</span>`).join('')}</div>`;
    $('slotsLabel').textContent = `1 / ${state.level >= 3 ? 2 : 1}`;
  }
  function updateStats() {
    $('suspicionValue').textContent = Math.max(0, state.suspicion);
    $('suspicionBar').style.width = `${Math.min(100, 12 + Math.max(0, state.suspicion) * 11)}%`;
    $('reputationValue').textContent = Math.max(0, state.reputation);
    $('reputationBar').style.width = `${Math.min(100, 10 + Math.max(0, state.reputation) * 10)}%`;
    $('concordMood').textContent = state.flags.concord || state.reputation > 3 ? 'HOPEFUL' : 'WATCHING';
    $('choirMood').textContent = state.flags.choirDeal ? 'CLAIMING' : state.suspicion > 4 ? 'HUNTING' : 'HOSTILE';
    $('courtMood').textContent = state.flags.court || state.flags.deal ? 'OWNS A DEBT' : state.suspicion > 3 ? 'HUNGRY' : 'WAITING';
    $('seekerCount').textContent = state.proof ? 'A FEW MORE' : 'FEW REMAIN';
  }
  function notify(message) {
    const el = $('toast'); el.textContent = message; el.classList.add('visible'); clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('visible'), 2600);
  }
  function openJournal() {
    $('modalEyebrow').textContent = 'FIELD JOURNAL';
    const entries = state.log.length ? state.log.map((entry) => `<div class="journal-entry"><b>${entry.day === 0 ? 'PROLOGUE' : `DAY ${String(entry.day).padStart(2, '0')}`}</b><p>${entry.text}</p></div>`).join('') : '<p>No entries yet. The road is still waiting for a choice.</p>';
    const lore = `<h2>Things the world believes</h2><p>Women stopped ageing beyond their prime. Men stopped being born. Neither has a trusted explanation. Elves once worked with humans to find a cure; now many believe humanity caused the curse and hid the truth.</p><p>Your gift is not known to be real. Each person who witnesses it has to decide what they saw. Your body is read as female. If one woman discovers the truth of your birth, her belief belongs to her alone; others dismiss her.</p><h2>Rules of the Last Mercy</h2><p>At Level I, one living human life buys seven days of motion in one dead body. The sacrifice’s life leaves an echo in the revived person’s starting attributes. The body keeps every wound and loss. A fatal injury must be stabilized; a missing head must be recovered. The soul returns only if it chooses—and if the body can hold it. Failure leaves a new, soulless person, loyal to the one who called them.</p>`;
    $('modalBody').innerHTML = `${lore}<h2>What you remember</h2>${entries}`; $('modal').showModal();
  }
  function openPowerInfo() {
    $('modalEyebrow').textContent = 'THE LAST MERCY · LEVEL I';
    $('modalBody').innerHTML = `<h2>Motion is not life.</h2><p>You can make a dead body move for a time. The world has no record of this gift, and no faction knows whether it is real. They want access to the power anyway—through a bargain, a chain, or the body it leaves behind.</p><p>At Level I, one human life is required for one revival. The sacrifice’s worth shapes the revived person’s attributes. Only one body can be held at once. The borrowed week is seven days.</p><p>The revived has no soul during that week. They obey only you. Their injuries do not heal. Recover any missing fatal body part and stabilize mortal wounds before time ends. Then open the way: the soul may return, or the revival fails into a new person born without the original soul.</p><p>Insight from records, choices, and trust can improve the gift. Upgrades change future revivals, not an active tether.</p>`; $('modal').showModal();
  }
  function restart() {
    if (state.node !== 'opening' && !window.confirm('Begin a new story? Your current journey will be erased.')) return;
    state = initialState(); save(); closeModal(); render(); notify('A new road. A different mercy.');
  }
  function closeModal() { if ($('modal').open) $('modal').close(); }
  function toggleAudio() {
    const btn = $('soundButton');
    if (audioContext) {
      audioNodes.forEach((n) => { try { n.stop(); } catch (e) {} }); audioNodes = []; audioContext.close(); audioContext = null;
      btn.title = 'Ambient sound is off'; btn.style.color = ''; notify('Ambient sound off.'); return;
    }
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      const gain = audioContext.createGain(); gain.gain.value = 0.012; gain.connect(audioContext.destination);
      [55, 82.4].forEach((freq, i) => { const osc = audioContext.createOscillator(); osc.type = i ? 'triangle' : 'sine'; osc.frequency.value = freq; osc.connect(gain); osc.start(); audioNodes.push(osc); });
      btn.title = 'Ambient sound is on'; btn.style.color = '#d39872'; notify('A low road-wind drone is playing.');
    } catch (e) { notify('Audio is not available in this browser.'); }
  }

  $('upgradeButton').addEventListener('click', openUpgrades);
  $('powerInfo').addEventListener('click', openPowerInfo);
  $('journalButton').addEventListener('click', openJournal);
  $('journalLink').addEventListener('click', openJournal);
  $('mobileJournal').addEventListener('click', openJournal);
  $('restartButton').addEventListener('click', restart);
  $('mobileRestart').addEventListener('click', restart);
  $('modalClose').addEventListener('click', closeModal);
  $('modal').addEventListener('click', (event) => { if (event.target === $('modal')) closeModal(); });
  $('soundButton').addEventListener('click', toggleAudio);
  $('homeLink').addEventListener('click', (e) => { e.preventDefault(); if (state.node === 'opening') window.scrollTo({ top: 0, behavior: 'smooth' }); else openJournal(); });
  document.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'j' && !$('modal').open && !event.altKey && !event.ctrlKey && !event.metaKey) { event.preventDefault(); openJournal(); }
    if (event.key === 'Escape' && $('modal').open) closeModal();
  });
  render();
})();
