const skill = (id, title, summary, tags, instructions) => ({
  id, type: 'skill', title, summary, tags,
  content: `---
name: ${id}
description: ${summary}
---

# ${title}

${instructions}`
});

const prompt = (id, title, summary, tags, content) => ({
  id, type: 'prompt', title, summary, tags, content
});

function makeModelXml(name, partName, color, source, options = {}) {
  const safe = value => String(value).replace(/[<>&'"]/g, character => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
  })[character]);
  const position = options.position || { x: 0, y: 3, z: 0 };
  const partReferent = 'RBX1';
  const promptXml = options.actionText ? `
    <Item class="ProximityPrompt" referent="RBX2">
      <Properties>
        <float name="HoldDuration">0</float>
        <bool name="Enabled">true</bool>
        <bool name="RequiresLineOfSight">false</bool>
        <float name="MaxActivationDistance">10</float>
        <string name="ActionText">${safe(options.actionText)}</string>
        <string name="ObjectText">${safe(options.objectText || partName)}</string>
        <string name="Name">ProximityPrompt</string>
      </Properties>
    </Item>` : '';
  const scriptReferent = options.actionText ? 'RBX3' : 'RBX2';
  const scriptXml = `
    <Item class="Script" referent="${scriptReferent}">
      <Properties>
        <bool name="Disabled">false</bool>
        <ProtectedString name="Source"><![CDATA[${source}]]></ProtectedString>
        <string name="Name">${safe(options.scriptName || 'ServerStarter')}</string>
      </Properties>
    </Item>`;
  const partXml = `
    <Item class="Part" referent="${partReferent}">
      <Properties>
        <bool name="Anchored">true</bool>
        <bool name="CanCollide">${options.canCollide === true}</bool>
        <bool name="CanTouch">true</bool>
        <CoordinateFrame name="CFrame">
          <X>${position.x}</X><Y>${position.y}</Y><Z>${position.z}</Z>
          <R00>1</R00><R01>0</R01><R02>0</R02>
          <R10>0</R10><R11>1</R11><R12>0</R12>
          <R20>0</R20><R21>0</R21><R22>1</R22>
        </CoordinateFrame>
        <Vector3 name="Size"><X>${options.size?.x || 2}</X><Y>${options.size?.y || 2}</Y><Z>${options.size?.z || 2}</Z></Vector3>
        <Color3 name="Color3"><R>${color[0]}</R><G>${color[1]}</G><B>${color[2]}</B></Color3>
        <string name="Name">${safe(partName)}</string>
      </Properties>${promptXml}${options.rootScript ? '' : scriptXml}
    </Item>`;
  const rootScriptXml = options.rootScript ? scriptXml : '';
  return `<?xml version="1.0" encoding="utf-8"?>
<roblox version="4">
  <External>null</External><External>nil</External>
  <Item class="Model" referent="RBX0">
    <Properties><bool name="Archivable">true</bool><string name="Name">${safe(name)}</string></Properties>
    ${partXml}${rootScriptXml}
  </Item>
</roblox>`;
}

const folders = [
  {
    name: 'Claude Skills',
    resources: [
      skill('roblox-systems-architect', 'Roblox Systems Architect', 'Plan a small, maintainable Roblox feature with clear server/client ownership and Studio file paths.', ['architecture', 'Luau'],
`Act as a practical Roblox systems architect. First restate the player-facing goal and identify the smallest playable version.

When planning or changing a system:
- Name the exact Roblox Studio instances and script paths to create or edit.
- Keep authoritative game state and validation on the server; use clients for input, presentation, and prediction only.
- Prefer typed Luau, small modules, explicit dependencies, and existing project conventions.
- Explain important trade-offs briefly and avoid inventing services or APIs.
- Identify failure cases and give a short Studio test plan.

Do not generate an entire game when one feature is requested. Ask a focused question only when a missing decision blocks a safe implementation.`),
      skill('roblox-gameplay-engineer', 'Roblox Gameplay Engineer', 'Turn a game mechanic into readable Luau scripts, a playable loop, and a concise Studio test plan.', ['gameplay', 'Luau'],
`Act as a senior Roblox gameplay engineer. Build the mechanic as a small, testable slice.

For each implementation, provide:
1. The Explorer hierarchy and exact script locations.
2. Typed Luau that uses existing Roblox APIs and handles cleanup.
3. Clear ownership for server logic, client input, and shared configuration.
4. A brief explanation of how to playtest the feature in Studio.

Keep the first version deliberately small. Use attributes or modules only when they simplify the design. Do not silently leave placeholder code, TODO-only handlers, or unconnected UI. If the project structure is unknown, show a proposed hierarchy before assuming it exists.`),
      skill('roblox-studio-ui-builder', 'Roblox Studio UI Builder', 'Create responsive, accessible Roblox interfaces with clear input states and client/server boundaries.', ['UI', 'UX'],
`Act as a Roblox UI engineer. Design interfaces for mouse, touch, and gamepad where appropriate.

Specify the ScreenGui hierarchy, layout constraints, sizing strategy, and input behavior. Use anchors, constraints, and automatic sizing rather than fixed desktop-only coordinates. Include loading, empty, disabled, and error states when relevant. Keep UI presentation on the client and validate any requested game action on the server.

Use readable typed Luau, disconnect temporary connections, and avoid expensive work every frame. Include a short test checklist for different screen sizes and input types.`),
      skill('roblox-luau-reviewer', 'Luau Code Reviewer', 'Review Luau changes for correctness, lifecycle bugs, performance, and testability before polishing style.', ['review', 'debugging'],
`Review the supplied Roblox/Luau code like a careful teammate. Prioritize concrete defects over style.

Check for:
- Incorrect assumptions about Roblox API behavior or script execution context.
- Nil and lifecycle cases, duplicate event connections, and cleanup.
- Client/server trust boundaries and unvalidated remote input.
- Unbounded loops, unnecessary per-frame work, and avoidable replication.
- Data persistence failures and missing player-leave handling.

Report findings with severity, file or instance path, the triggering case, and a minimal correction. If there are no actionable issues, say so and list the most useful tests. Do not claim code was run unless it was actually run in Studio.`),
      skill('roblox-network-safety', 'Multiplayer & Remote Safety', 'Design server-authoritative multiplayer features and validate RemoteEvent and RemoteFunction inputs.', ['multiplayer', 'defensive'],
`Help build Roblox multiplayer systems with the server as the source of truth.

For every remote boundary, specify the expected argument types, size limits, rate limits, permission checks, and server-side state checks. Treat client values as untrusted requests, never as proof of rewards, damage, ownership, or position. Keep validation proportional to the feature and avoid collecting unnecessary player data.

Use clear typed Luau and explain what the server accepts or rejects. Include abuse-oriented test cases for malformed, repeated, stale, and unauthorized requests. This skill is for protecting a game's own systems, not bypassing another game's protections.`)
    ]
  },
  {
    name: 'Game Design Prompts',
    resources: [
      prompt('prototype-from-idea', 'Idea → Playable Prototype', 'Scope an idea into one testable Roblox gameplay loop with a clear first milestone.', ['design', 'prototype'],
`You are my Roblox Studio prototyping partner.

Game idea: [describe the idea]
Target players: [solo / small group / public server]
Constraints: [time, experience, platform]

Help me define a playable 15-minute prototype, not a full live-service game.
1. State the core player action and the reason to repeat it.
2. Propose one short gameplay loop and one success/failure condition.
3. List the minimum map pieces, UI, and scripts needed.
4. Mark what belongs on the server and what belongs on the client.
5. Give a build order with one Studio playtest after each milestone.
6. List two tempting features to defer.

Call out assumptions instead of making them invisible. Keep the scope small enough for a first playable session.`),
      prompt('gameplay-loop-workshop', 'Design a Repeatable Game Loop', 'Shape a concise loop, rewards, pacing, and playtest questions before implementation.', ['design', 'balance'],
`Help me design a repeatable loop for this Roblox game: [game concept].

Players should: [main action]
Session length: [target]
Audience/platform: [details]

Propose three loop variations, then recommend one using clarity, replay value, and implementation cost. For the recommendation, define the 30-second moment-to-moment loop, a 5-minute goal, the reward, and one failure or recovery state. Avoid manipulative timers or pay-to-win assumptions. Finish with a paper prototype test I can run with three players before building the full system.`)
    ]
  },
  {
    name: 'Feature Prompts',
    resources: [
      prompt('vertical-slice-builder', 'Build One Vertical Slice', 'Ask Claude for a complete but intentionally small feature with paths, code, and verification.', ['implementation', 'milestone'],
`Implement one vertical slice for my Roblox game.

Feature: [describe one player-visible feature]
Current Explorer hierarchy: [paste relevant folders/scripts]
Existing conventions: [paste or say unknown]

Before coding, summarize the slice and list the exact files/instances you will touch. Keep client presentation separate from server-authoritative state. Use typed Luau and connect every UI action to working behavior. Implement only this slice; do not add unrelated systems.

After the code, give me: (1) setup steps in Studio, (2) a focused test checklist including one failure case, and (3) any assumptions you made. If a necessary API or project detail is unknown, ask before inventing it.`),
      prompt('quest-system-starter', 'Quest System Starter', 'Plan a compact server-owned quest with progress, completion, and one clear UI state.', ['systems', 'quests'],
`Design and implement a tiny quest system for Roblox Studio.

Quest: [objective]
Player reward: [reward]
Project hierarchy: [paste it]

Keep the first version to one quest and one progress condition. Define a typed quest configuration, server-owned progress and completion, and a client UI state that cannot grant rewards by itself. Show the Explorer hierarchy and full scripts with paths. Handle player joining/leaving and avoid saving until I confirm which data store pattern the project uses. End with a Studio test plan for incomplete, complete, repeat, and disconnect cases.`),
      prompt('responsive-game-ui', 'Responsive Roblox Game UI', 'Create a practical ScreenGui hierarchy and adapt it for touch, mouse, and small screens.', ['UI', 'input'],
`Build the UI for this Roblox feature: [feature].

Target devices: [phone/tablet/desktop/console]
Existing UI hierarchy: [paste or say none]

Describe the ScreenGui and instance hierarchy, then write the Luau needed to connect the real interaction. Use responsive constraints and readable touch targets. Include loading, empty, and error states only where the feature needs them. Keep presentation client-side and send only a narrow request to the server for game-state changes. Give me steps to verify the layout at small and large viewport sizes.`),
      prompt('save-data-design', 'Plan Player Save Data', 'Choose a small persistence schema and test the failure paths before storing player progress.', ['data', 'persistence'],
`Help me plan persistence for this Roblox feature: [feature].

Fields to save: [list]
Current data system: [paste existing code or say none]

Do not immediately rewrite my data layer. First propose the smallest schema, ownership rules, migration/versioning approach, and what must never be trusted from a client. Then outline how to handle load failure, save failure, retries, player leaving, and Studio testing. Use Roblox DataStoreService guidance accurately; clearly label any project assumptions. Wait for my approval before generating a full implementation.`)
    ]
  },
  {
    name: 'Debug & Playtest',
    resources: [
      prompt('luau-error-investigator', 'Find the Cause of a Luau Error', 'Trace an error from its exact message and call site, then suggest a minimal verifiable fix.', ['debugging', 'Luau'],
`Help me diagnose this Roblox Studio error without guessing.

Exact Output message and stack trace:
[paste]

Relevant script and Explorer path:
[paste]

What I expected / what happened:
[describe]

Trace the error from the first relevant stack frame. Identify the specific value or lifecycle assumption that failed. Suggest the smallest fix, explain why it works, and give me one reproduction test plus one regression test. If the evidence is insufficient, tell me exactly which additional line or object state to inspect.`),
      prompt('defensive-gameplay-review', 'Defensive Multiplayer Review', 'Review my own Roblox feature for trust-boundary mistakes and give reproducible Studio tests.', ['security', 'review'],
`Review this Roblox feature for defensive multiplayer correctness.

Feature and threat model: [describe]
Relevant server/client scripts and remotes: [paste]

Check whether the server validates player identity, types, bounds, permissions, current game state, and request frequency. Look for client-controlled rewards or outcomes, duplicate requests, stale state, and missing cleanup. Report concrete findings with file paths and safe fixes, then give Studio test cases using multiple test clients. Do not suggest exploiting third-party games or bypassing platform protections.`),
      prompt('playtest-release-checklist', 'Small-Team Playtest Checklist', 'Turn a feature into a short, observable playtest with acceptance criteria and edge cases.', ['testing', 'release'],
`Create a focused playtest checklist for this Roblox change: [feature].

Players/devices to test: [details]
Expected outcome: [what success looks like]

Write 6–10 checks with clear setup, action, and observable result. Cover the normal path, one boundary case, one disconnect/rejoin case if relevant, and touch controls if supported. Separate launch blockers from polish. Do not include checks that cannot be observed in Roblox Studio. Finish with the one metric or player question that would best inform the next iteration.`)
    ]
  },
  {
    name: 'Studio Models',
    resources: [
      {
        id: 'collectible-pickup-kit', type: 'model', title: 'Collectible Pickup Kit',
        summary: 'A Studio-importable token with a ProximityPrompt and a small server-side collection example.',
        tags: ['pickup', 'RBXMX'], scriptName: 'CollectToken',
        source: `local prompt = script.Parent:WaitForChild("ProximityPrompt")
local collected = false

prompt.Triggered:Connect(function(player)
	if collected or not player:IsA("Player") then
		return
	end

	collected = true
	player:SetAttribute("Coins", (player:GetAttribute("Coins") or 0) + 1)
	prompt.Enabled = false
	script.Parent.Transparency = 1
	script.Parent.CanTouch = false
	task.wait(0.15)
	script.Parent:Destroy()
end)`,
        setup: 'Import the .rbxmx into Roblox Studio, place the model in Workspace, and test with a Studio player. The server script increments a Coins player attribute; connect that attribute to your own UI or save system.'
      },
      {
        id: 'prompt-door-kit', type: 'model', title: 'Prompt-Controlled Door',
        summary: 'A simple anchored door that opens and closes from a server-handled proximity prompt.',
        tags: ['interaction', 'RBXMX'], scriptName: 'ToggleDoor',
        source: `local door = script.Parent
local prompt = door:WaitForChild("ProximityPrompt")
local open = false
local busy = false

prompt.Triggered:Connect(function(player)
	if busy or not player:IsA("Player") then
		return
	end

	busy = true
	open = not open
	door.CanCollide = not open
	door.Transparency = open and 0.65 or 0
	prompt.ActionText = open and "Close" or "Open"
	task.wait(0.35)
	busy = false
end)`,
        setup: 'Import the .rbxmx into Workspace and test the prompt in Play mode. This is a minimal shared door; add a key/permission check on the server before using it as a locked game mechanic.'
      },
      {
        id: 'round-controller-kit', type: 'model', title: 'Round Controller Starter',
        summary: 'A small controller model that publishes intermission and round state as attributes.',
        tags: ['rounds', 'RBXMX'], scriptName: 'RoundController',
        source: `local controller = script.Parent
local intermissionLength = 12
local roundLength = 90

while true do
	controller:SetAttribute("State", "Intermission")
	for seconds = intermissionLength, 1, -1 do
		controller:SetAttribute("TimeLeft", seconds)
		task.wait(1)
	end

	controller:SetAttribute("State", "Round")
	for seconds = roundLength, 1, -1 do
		controller:SetAttribute("TimeLeft", seconds)
		task.wait(1)
	end
end`,
        setup: 'Import the .rbxmx into Workspace. The server Script starts the loop and updates State/TimeLeft attributes; use those as a starting signal for your own round logic and UI.'
      }
    ]
  }
];

const resourceCount = folders.reduce((total, folder) => total + folder.resources.length, 0);

for (const resource of folders.flatMap(folder => folder.resources)) {
  if (resource.type === 'model') {
    resource.modelXml = makeModelXml(
      resource.title,
      resource.id === 'round-controller-kit' ? 'ControllerAnchor' : resource.title.replace(' Kit', ''),
      resource.id === 'collectible-pickup-kit' ? [1, .73, .24] : resource.id === 'prompt-door-kit' ? [.48, .67, .92] : [.65, .49, .96],
      resource.source,
      resource.id === 'round-controller-kit'
        ? { rootScript: true, scriptName: resource.scriptName, size: { x: 5, y: 1, z: 1 } }
        : { actionText: resource.id === 'prompt-door-kit' ? 'Open' : 'Collect', objectText: resource.id === 'prompt-door-kit' ? 'Door' : 'Token', scriptName: resource.scriptName, canCollide: resource.id === 'prompt-door-kit' }
    );
    resource.preview = resource.source;
  } else {
    resource.preview = resource.content;
  }
}

function setupVault(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('VSK Vault requires a 2D canvas context.');

  const defaults = {
    color: '#b58aff', glow: 3, glowSize: 2.5, nodeSize: 7, links: 1.5,
    rings: .3, beads: 1000, speed: 8, spin: 4, comets: true, pulse: true,
    stars: true, folderNames: true, saveGpu: true, quality: 'max',
    starDensity: 1.5, holeSize: 1, diskGlow: 1.25, diskSpeed: 1.2, vibrance: 1.4
  };
  const settings = { ...defaults };
  const nexusSettings = {
    theme: 'aurora', form: 'galaxy', brain: 48, spread: 54, groupsBy: 'folder',
    colorBy: 'area', color: '#8de8ff', showBody: true, showNotes: true,
    showLabels: true, allLinks: false, turning: true, speed: 46, pointSize: 100, query: '', areaFilter: -1
  };
  const nexusThemes = {
    aurora: ['#78e7ff', '#ae8cff', '#58cfff', '#f4d184', '#63edc4'],
    ember: ['#ff9b68', '#ffcf68', '#ff6680', '#ee8d53', '#f4d184'],
    ice: ['#a8f4ff', '#8eb8ff', '#d2f3ff', '#80d9ff', '#c4dbff'],
    synthwave: ['#ff6fd8', '#9d78ff', '#53d9ff', '#fb7fa5', '#77f0d7'],
    classic: ['#c17aff', '#55d9ff', '#ff69c9', '#ffd174', '#68edc2'],
    mono: ['#e8e8f4', '#bfc6d7', '#9ea8bc', '#d5d9e3', '#858ea2']
  };
  const notes = [];
  const edges = [];
  const stars = [];
  const rings = [];
  const folderPalette = ['#c17aff', '#55d9ff', '#ff69c9', '#ffd174', '#68edc2'];
  const nexusPalette = ['#c568ff', '#936aff', '#ff59c7', '#48d9ff', '#ffc85b', '#64f2bd'];
  const nexusParticles = [];
  const nexusCanvas = document.createElement('canvas');
  nexusCanvas.width = 1024;
  nexusCanvas.height = 1024;
  const nexusCtx = nexusCanvas.getContext('2d');
  if (!nexusCtx) throw new Error('VSK Vault requires a 2D canvas context for the Nexus preview.');
  let nexusCanvasVibrance = -1;
  const projected = new Float32Array(resourceCount * 3);
  const nexusProjected = new Float32Array(resourceCount * 2);
  const nexusFolderProjected = new Float32Array(folders.length * 2);
  const folderNodes = folders.map(() => []);
  let seed = 4271903;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const normalize = (x, y, z) => {
    const length = Math.hypot(x, y, z) || 1;
    return { x: x / length, y: y / length, z: z / length };
  };

  let noteId = 0;
  folders.forEach((folder, folderIndex) => {
    const azimuth = folderIndex / folders.length * Math.PI * 2 - Math.PI / 2;
    const elevation = Math.sin(folderIndex * 2.39) * .42;
    const horizontal = Math.cos(elevation);
    folder.x = horizontal * Math.cos(azimuth);
    folder.y = Math.sin(elevation);
    folder.z = horizontal * Math.sin(azimuth);
    folder.count = folder.resources.length;
    folder.resources.forEach((resource, index) => {
      const direction = normalize(
        folder.x + (random() - .5) * .74,
        folder.y + (random() - .5) * .74,
        folder.z + (random() - .5) * .74
      );
      const distance = .43 + random() * .48 + index * .018;
      notes.push({
        x: direction.x * distance, y: direction.y * distance, z: direction.z * distance,
        size: .9 + random() * .55, folder: folderIndex, id: ++noteId, resource
      });
      folderNodes[folderIndex].push(noteId - 1);
    });
  });

  const edgeSet = new Set();
  for (let i = 0; i < notes.length; i++) {
    const closest = [];
    for (let j = 0; j < notes.length; j++) {
      if (i === j) continue;
      const a = notes[i], b = notes[j];
      const distance = (a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2;
      if (closest.length === 5 && distance >= closest[closest.length - 1][0]) continue;
      let position = closest.length;
      while (position > 0 && closest[position - 1][0] > distance) position--;
      closest.splice(position, 0, [distance, j]);
      if (closest.length > 5) closest.pop();
    }
    for (const [, j] of closest) {
      const a = Math.min(i, j), b = Math.max(i, j), key = `${a}:${b}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([a, b]);
      }
    }
  }

  for (let i = 0; i < 1450; i++) {
    stars.push({ x: random(), y: random(), size: .25 + random() * .8, phase: random() * Math.PI * 2, brightness: .12 + random() * .52 });
  }
  for (let i = 0; i < 30; i++) {
    rings.push({ radius: .68 + random() * .9, tilt: .13 + random() * .52, angle: random() * Math.PI * 2, speed: (random() - .5) * .000045 });
  }
  for (let i = 0; i < 1450; i++) {
    const angle = random() * Math.PI * 2;
    const depth = random() * 2 - 1;
    const spread = Math.pow(random(), 1.12) * Math.sqrt(1 - depth * depth);
    const colorIndex = Math.floor(random() * nexusPalette.length);
    nexusParticles.push({
      x: Math.cos(angle) * spread,
      y: Math.sin(angle) * spread * .84,
      z: depth * .62,
      size: .8 + random() * 1.4,
      colorIndex
    });
  }

  function renderNexusParticles() {
    if (nexusCanvasVibrance === settings.vibrance) return;
    nexusCtx.clearRect(0, 0, nexusCanvas.width, nexusCanvas.height);
    const paths = nexusPalette.map(() => new Path2D());
    for (const particle of nexusParticles) {
      const path = paths[particle.colorIndex];
      const x = 512 + particle.x * 430;
      const y = 512 + particle.y * 430;
      const size = particle.size * (1 + particle.z * .12);
      path.moveTo(x + size, y);
      path.arc(x, y, size, 0, Math.PI * 2);
    }
    nexusCtx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < paths.length; i++) {
      nexusCtx.fillStyle = nexusPalette[i];
      nexusCtx.globalAlpha = Math.min(.95, .56 * settings.vibrance);
      nexusCtx.shadowColor = nexusPalette[i];
      nexusCtx.shadowBlur = 4;
      nexusCtx.fill(paths[i]);
    }
    nexusCtx.globalAlpha = 1;
    nexusCtx.shadowBlur = 0;
    nexusCtx.globalCompositeOperation = 'source-over';
    nexusCanvasVibrance = settings.vibrance;
  }

  let width = 0, height = 0, dpr = 1, radius = 0, zoom = 1, targetZoom = 1, rotationX = .12, rotationY = .2, panX = 0, panY = 0;
  let targetRotationX = rotationX, targetRotationY = rotationY, targetPanX = 0, targetPanY = 0;
  let rotationVelocityX = 0, rotationVelocityY = 0, panVelocityX = 0, panVelocityY = 0, lastPointerMoveTime = 0;
  let pointerMode = '', pointerStart = null, lastX = 0, lastY = 0, lastFrame = 0, frameCount = 0, fpsTime = 0;
  let selectedIndex = -1, selectedFolder = -1, hoveredNexusIndex = -1, focused = false, raf = 0, pulseStarted = 0, activeFolder = -1, arrival = null, deepSpace = false, nexusSpace = false;
  const introStarted = performance.now();
  const prefersReducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const introDuration = prefersReducedMotion ? 0 : 2400;
  let selectionHandler = () => {};

  function baseRadius() {
    const narrowFactor = Math.max(.18, .18 + (.13 * (600 - width)) / 240);
    return Math.min(width * (width < 600 ? narrowFactor : .18), height * .28, 270);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    if (!width || !height) return;
    const qualityScale = { fast: 1, high: 1.5, max: 2.4 }[settings.quality];
    const renderScale = nexusSpace ? Math.min(qualityScale, 1.5) : qualityScale;
    dpr = Math.min(window.devicePixelRatio || 1, renderScale, 4096 / Math.max(width, height));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    radius = baseRadius() * zoom;
  }

  function project(node, index, cx, cy) {
    const cosY = Math.cos(rotationY), sinY = Math.sin(rotationY);
    const cosX = Math.cos(rotationX), sinX = Math.sin(rotationX);
    const x1 = node.x * cosY + node.z * sinY, z1 = node.z * cosY - node.x * sinY;
    const y1 = node.y * cosX - z1 * sinX, z2 = node.y * sinX + z1 * cosX;
    const offset = index * 3;
    projected[offset] = cx + x1 * radius;
    projected[offset + 1] = cy - y1 * radius;
    projected[offset + 2] = z2;
  }

  function drawBackground(now, reveal) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, width, height);
    if (!settings.stars) return;
    const starCount = Math.round(stars.length * settings.starDensity / 1.5 * (deepSpace ? .3 : 1));
    ctx.fillStyle = '#dedee3';
    for (let i = 0; i < starCount; i++) {
      const star = stars[i];
      const twinkle = .55 + Math.sin(now * .0008 + star.phase) * .35;
      ctx.globalAlpha = star.brightness * twinkle * (.28 + .72 * reveal);
      ctx.fillRect(star.x * width, star.y * height, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawRings(now, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.lineWidth = .65;
    ctx.strokeStyle = settings.color;
    for (const ring of rings) {
      const angle = ring.angle + now * ring.speed * Math.max(.2, settings.spin);
      const orbitRadius = radius * (1.04 + ring.radius * .43);
      ctx.save();
      ctx.rotate(angle);
      ctx.scale(1, ring.tilt);
      ctx.globalAlpha = .012 + settings.rings * .3;
      ctx.beginPath();
      ctx.ellipse(0, 0, orbitRadius, orbitRadius, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawOrbitParticles(now, cx, cy) {
    const beadCount = Math.round(settings.beads * .08);
    ctx.fillStyle = settings.color;
    for (let i = 0; i < beadCount; i++) {
      const ring = rings[(i * 7) % rings.length];
      const angle = now * .0001 * settings.speed + i * 2.399;
      const orbitRadius = radius * (1.04 + ring.radius * .43);
      const rotation = ring.angle + now * ring.speed * settings.spin;
      const ox = Math.cos(angle) * orbitRadius, oy = Math.sin(angle) * orbitRadius * ring.tilt;
      const x = cx + ox * Math.cos(rotation) - oy * Math.sin(rotation);
      const y = cy + ox * Math.sin(rotation) + oy * Math.cos(rotation);
      ctx.globalAlpha = .18 + ((i % 7) / 12);
      ctx.beginPath();
      ctx.arc(x, y, .45 + (i % 4) * .17, 0, Math.PI * 2);
      ctx.fill();
    }
    if (settings.comets) {
      for (let i = 0; i < 5; i++) {
        const ring = rings[(i * 5 + 2) % rings.length];
        const angle = now * .00013 * settings.speed + i * Math.PI * .4;
        const orbitRadius = radius * (1.04 + ring.radius * .43);
        const rotation = ring.angle + now * ring.speed * settings.spin;
        const pointAt = offset => {
          const a = angle - offset, x = Math.cos(a) * orbitRadius, y = Math.sin(a) * orbitRadius * ring.tilt;
          return { x: cx + x * Math.cos(rotation) - y * Math.sin(rotation), y: cy + x * Math.sin(rotation) + y * Math.cos(rotation) };
        };
        for (let segment = 9; segment > 0; segment--) {
          const start = pointAt(segment * .012), end = pointAt((segment - 1) * .012);
          ctx.globalAlpha = (1 - segment / 10) * .32;
          ctx.strokeStyle = settings.color;
          ctx.lineWidth = segment === 1 ? 1.5 : .7;
          ctx.beginPath();
          ctx.moveTo(start.x, start.y);
          ctx.lineTo(end.x, end.y);
          ctx.stroke();
        }
        const head = pointAt(0);
        ctx.globalAlpha = .95;
        ctx.shadowBlur = 10 * settings.glowSize;
        ctx.shadowColor = settings.color;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawNetwork(cx, cy) {
    for (let i = 0; i < notes.length; i++) project(notes[i], i, cx, cy);
    const visible = note => activeFolder < 0 || note.folder === activeFolder;
    const active = new Path2D(), dim = new Path2D();
    for (const [a, b] of edges) {
      const ai = a * 3, bi = b * 3;
      const isActive = visible(notes[a]) && visible(notes[b]);
      const path = isActive ? active : dim;
      path.moveTo(projected[ai], projected[ai + 1]);
      path.lineTo(projected[bi], projected[bi + 1]);
    }
    ctx.lineWidth = .55;
    ctx.strokeStyle = settings.color;
    ctx.globalAlpha = .03 * Math.min(settings.links, 1.5) * settings.vibrance;
    ctx.stroke(dim);
    ctx.globalAlpha = .22 * Math.min(settings.links, 1.5) * settings.vibrance;
    ctx.stroke(active);
    ctx.globalAlpha = 1;

    const dimBack = folderPalette.map(() => new Path2D());
    const activeBack = folderPalette.map(() => new Path2D());
    const dimFront = folderPalette.map(() => new Path2D());
    const activeFront = folderPalette.map(() => new Path2D());
    for (let i = 0; i < notes.length; i++) {
      const offset = i * 3, depth = projected[offset + 2], node = notes[i];
      const size = settings.nodeSize * .45 * node.size * (.72 + Math.max(0, depth) * .48);
      const matched = visible(node);
      const paletteIndex = node.folder % folderPalette.length;
      const path = matched ? (depth > 0 ? activeFront : activeBack) : (depth > 0 ? dimFront : dimBack);
      path[paletteIndex].moveTo(projected[offset] + size, projected[offset + 1]);
      path[paletteIndex].arc(projected[offset], projected[offset + 1], size, 0, Math.PI * 2);
    }
    const intensity = Math.min(1, settings.vibrance);
    for (let i = 0; i < folderPalette.length; i++) {
      ctx.fillStyle = folderPalette[i];
      ctx.globalAlpha = .12 * intensity;
      ctx.fill(dimBack[i]);
      ctx.fill(dimFront[i]);
      ctx.globalAlpha = .36 * intensity;
      ctx.fill(activeBack[i]);
      ctx.globalAlpha = Math.min(1, .9 * settings.vibrance);
      ctx.shadowColor = folderPalette[i];
      ctx.shadowBlur = 5 * settings.glowSize * settings.vibrance;
      ctx.fill(activeFront[i]);
    }
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  function drawNexusCluster(now, reveal) {
    const cx = width * .5 + panX * .22;
    const cy = height * .5 + panY * .22;
    const cloudProgress = Math.min(1, Math.max(0, (zoom - 11) / 9));
    const cloudRadius = Math.min(width, height) * (.34 + cloudProgress * .045);
    const appearance = Math.min(1, Math.max(0, (zoom - 10.5) / 2));
    const orbit = prefersReducedMotion || !nexusSettings.turning ? 0 : now * .000014 * nexusSettings.speed / 46;
    const rotationYCloud = rotationY + orbit;
    const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, cloudRadius * 1.5);
    halo.addColorStop(0, 'rgba(126,65,194,.17)');
    halo.addColorStop(.55, 'rgba(73,55,147,.075)');
    halo.addColorStop(1, 'rgba(22,18,42,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, cloudRadius * 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-.16 + (prefersReducedMotion ? 0 : Math.sin(now * .00008) * .025));
    ctx.setLineDash([1.5, 6]);
    ctx.lineWidth = .8;
    ctx.strokeStyle = `rgba(157,129,255,${Math.min(.4, .18 * settings.vibrance) * appearance})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, cloudRadius * 1.38, cloudRadius * .57, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    renderNexusParticles();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotationYCloud);
    ctx.scale(1, Math.max(.55, Math.cos(rotationX) * .84));
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = appearance * reveal;
    ctx.drawImage(nexusCanvas, -cloudRadius, -cloudRadius, cloudRadius * 2, cloudRadius * 2);
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    drawNexusGraph(now, cx, cy, cloudRadius * 2.25, appearance * reveal);
  }

  function nexusGroupIndex(note) {
    if (nexusSettings.groupsBy === 'type') {
      return note.resource.type === 'skill' ? 0 : note.resource.type === 'prompt' ? 1 : 2;
    }
    return note.folder;
  }

  function isNexusNoteVisible(index) {
    const note = notes[index];
    if (!note || (activeFolder >= 0 && note.folder !== activeFolder)) return false;
    const query = nexusSettings.query.trim().toLowerCase();
    return !query || `${note.resource.title} ${note.resource.summary} ${folders[note.folder].name}`.toLowerCase().includes(query);
  }

  function nexusNodeColor(note, index) {
    if (nexusSettings.colorBy === 'custom') return nexusSettings.color;
    if (nexusSettings.colorBy === 'type') {
      const typeIndex = note.resource.type === 'skill' ? 0 : note.resource.type === 'prompt' ? 2 : 4;
      return nexusThemes[nexusSettings.theme][typeIndex];
    }
    return nexusThemes[nexusSettings.theme][note.folder % nexusThemes[nexusSettings.theme].length];
  }

  function drawNexusGraph(now, cx, cy, graphRadius, reveal) {
    const groupNames = nexusSettings.groupsBy === 'type'
      ? ['Claude Skills', 'Prompts', 'Studio Models']
      : folders.map(folder => folder.name);
    const groupMembers = groupNames.map(() => []);
    const visibleIndexes = [];
    for (let i = 0; i < notes.length; i++) {
      nexusProjected[i * 2] = NaN;
      nexusProjected[i * 2 + 1] = NaN;
      if (!isNexusNoteVisible(i)) continue;
      visibleIndexes.push(i);
      groupMembers[nexusGroupIndex(notes[i])].push(i);
    }

    const groupCenters = groupNames.map(() => ({ x: 0, y: 0 }));
    const groupCounts = groupMembers.map(members => members.length);
    const groupAngles = groupNames.map((_, index) => index / groupNames.length * Math.PI * 2 - Math.PI / 2 + rotationY * .35);
    const brainScale = .75 + nexusSettings.brain * .0052;
    const spreadScale = .72 + nexusSettings.spread * .0052;
    const groupRadius = nexusSettings.form === 'clusters'
      ? .24 + nexusSettings.brain * .0025 + nexusSettings.spread * .0028
      : nexusSettings.form === 'orbs'
        ? .25 + nexusSettings.brain * .0015 + nexusSettings.spread * .003
        : .2 + nexusSettings.brain * .0055;
    const memberPositions = new Map();
    visibleIndexes.forEach((noteIndex, visibleIndex) => {
      const note = notes[noteIndex];
      const group = nexusGroupIndex(note);
      const members = groupMembers[group];
      const memberIndex = members.indexOf(noteIndex);
      const groupAngle = groupAngles[group];
      let x = 0, y = 0;
      if (nexusSettings.form === 'galaxy') {
        x = note.x * 1.12 * brainScale * spreadScale;
        y = note.y * 1.12 * brainScale * spreadScale;
      } else if (nexusSettings.form === 'timeline') {
        x = (visibleIndexes.length > 1 ? visibleIndex / (visibleIndexes.length - 1) - .5 : 0) * 1.72 * spreadScale;
        y = (group - (groupNames.length - 1) / 2) * .28 * brainScale;
      } else if (nexusSettings.form === 'blocks') {
        const columns = Math.max(3, Math.ceil(Math.sqrt(visibleIndexes.length * 1.4)));
        x = ((visibleIndex % columns) - (columns - 1) / 2) * .3 * spreadScale * brainScale;
        y = (Math.floor(visibleIndex / columns) - (Math.ceil(visibleIndexes.length / columns) - 1) / 2) * .31 * spreadScale * brainScale;
      } else if (nexusSettings.form === 'year') {
        x = (members.length > 1 ? memberIndex / (members.length - 1) - .5 : 0) * 1.15 * spreadScale;
        y = (group - (groupNames.length - 1) / 2) * .39 * brainScale;
      } else if (nexusSettings.form === 'radial') {
        const angle = visibleIndex * 2.399963 + rotationY * .3;
        const distance = .14 * brainScale + Math.sqrt((visibleIndex + 1) / visibleIndexes.length) * .7 * spreadScale;
        x = Math.cos(angle) * distance;
        y = Math.sin(angle) * distance;
      } else {
        const localAngle = memberIndex * 2.399963 + group * 1.17;
        const localSpread = nexusSettings.form === 'orbs'
          ? .1 + nexusSettings.spread * .0016
          : .045 + nexusSettings.spread * .0026;
        const localRadius = localSpread * Math.sqrt((memberIndex + 1) / Math.max(1, members.length));
        x = Math.cos(groupAngle) * groupRadius + Math.cos(localAngle) * localRadius;
        y = Math.sin(groupAngle) * groupRadius * .72 + Math.sin(localAngle) * localRadius * .72;
      }
      const cos = Math.cos(rotationY), sin = Math.sin(rotationY);
      const heightScale = Math.max(.56, Math.cos(rotationX) * .84);
      const point = {
        x: cx + (x * cos - y * sin) * graphRadius,
        y: cy + (x * sin + y * cos) * graphRadius * heightScale
      };
      nexusProjected[noteIndex * 2] = point.x;
      nexusProjected[noteIndex * 2 + 1] = point.y;
      memberPositions.set(noteIndex, point);
      groupCenters[group].x += point.x;
      groupCenters[group].y += point.y;
    });

    for (let group = 0; group < groupCenters.length; group++) {
      if (groupCounts[group]) {
        groupCenters[group].x /= groupCounts[group];
        groupCenters[group].y /= groupCounts[group];
      } else {
        groupCenters[group] = {
          x: cx + Math.cos(groupAngles[group]) * groupRadius * graphRadius,
          y: cy + Math.sin(groupAngles[group]) * groupRadius * graphRadius * .72
        };
      }
    }
    for (let group = 0; group < groupCenters.length; group++) {
      nexusFolderProjected[group * 2] = groupCenters[group].x;
      nexusFolderProjected[group * 2 + 1] = groupCenters[group].y;
    }

    const colors = nexusThemes[nexusSettings.theme];
    const linkPaths = colors.map(() => new Path2D());
    for (const [a, b] of edges) {
      if (!Number.isFinite(nexusProjected[a * 2]) || !Number.isFinite(nexusProjected[b * 2])) continue;
      if (!nexusSettings.allLinks && nexusGroupIndex(notes[a]) !== nexusGroupIndex(notes[b])) continue;
      const colorIndex = nexusGroupIndex(notes[a]) % colors.length;
      const path = linkPaths[colorIndex];
      path.moveTo(nexusProjected[a * 2], nexusProjected[a * 2 + 1]);
      path.lineTo(nexusProjected[b * 2], nexusProjected[b * 2 + 1]);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineWidth = .65;
    for (let i = 0; i < linkPaths.length; i++) {
      ctx.strokeStyle = colors[i];
      ctx.globalAlpha = (nexusSettings.allLinks ? .22 : .32) * reveal;
      ctx.shadowColor = colors[i];
      ctx.shadowBlur = 4;
      ctx.stroke(linkPaths[i]);
    }
    ctx.shadowBlur = 0;
    if (nexusSettings.showBody) {
      for (let group = 0; group < groupCenters.length; group++) {
        const center = groupCenters[group], members = groupMembers[group];
        if (!members.length) continue;
        const color = colors[group % colors.length];
        ctx.strokeStyle = color;
        ctx.globalAlpha = .14 * reveal;
        ctx.lineWidth = .5;
        ctx.beginPath();
        for (const noteIndex of members) {
          const point = memberPositions.get(noteIndex);
          ctx.moveTo(center.x, center.y);
          ctx.lineTo(point.x, point.y);
        }
        ctx.stroke();
        const bodyRadius = 7 + Math.sqrt(members.length) * 2.2;
        const bodyGlow = ctx.createRadialGradient(center.x, center.y, 0, center.x, center.y, bodyRadius * 3);
        bodyGlow.addColorStop(0, hexAlpha(color, .28 * reveal));
        bodyGlow.addColorStop(1, hexAlpha(color, 0));
        ctx.fillStyle = bodyGlow;
        ctx.beginPath();
        ctx.arc(center.x, center.y, bodyRadius * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = .92 * reveal;
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(center.x, center.y, bodyRadius * .34, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (nexusSettings.showLabels) {
      for (let group = 0; group < groupCenters.length; group++) {
        const members = groupMembers[group];
        if (!members.length) continue;
        const center = groupCenters[group];
        const color = colors[group % colors.length];
        const label = `${groupNames[group]}  ${members.length}`;
        ctx.font = '600 9px Inter, Arial, sans-serif';
        const labelWidth = ctx.measureText(label).width + 22;
        const labelX = center.x - labelWidth / 2;
        const labelY = center.y - (7 + Math.sqrt(members.length) * 2.2) - 22;
        ctx.shadowBlur = 0;
        ctx.globalAlpha = .9 * reveal;
        ctx.fillStyle = 'rgba(7,11,18,.88)';
        ctx.beginPath();
        ctx.roundRect(labelX, labelY, labelWidth, 18, 9);
        ctx.fill();
        ctx.strokeStyle = hexAlpha(color, .45);
        ctx.lineWidth = .7;
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(labelX + 8, labelY + 9, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e5f1fb';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, labelX + 14, labelY + 9);
      }
    }
    if (nexusSettings.showNotes) {
      for (const noteIndex of visibleIndexes) {
        const note = notes[noteIndex];
        const x = nexusProjected[noteIndex * 2], y = nexusProjected[noteIndex * 2 + 1];
        const color = nexusNodeColor(note, noteIndex);
        const pointSize = (2 + note.size * 1.35) * nexusSettings.pointSize / 100;
        ctx.globalAlpha = .88 * reveal;
        ctx.fillStyle = color;
        ctx.shadowColor = color;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(x, y, pointSize, 0, Math.PI * 2);
        ctx.fill();
        if (noteIndex === selectedIndex || noteIndex === hoveredNexusIndex) {
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#f4f4ff';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(x, y, pointSize + 4, 0, Math.PI * 2);
          ctx.stroke();
          const title = note.resource.title;
          ctx.font = '600 9px Inter, Arial, sans-serif';
          const labelWidth = ctx.measureText(title).width + 14;
          ctx.fillStyle = 'rgba(7,10,16,.9)';
          ctx.beginPath();
          ctx.roundRect(x - labelWidth / 2, y + pointSize + 8, labelWidth, 18, 7);
          ctx.fill();
          ctx.fillStyle = '#f0eff7';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(title, x, y + pointSize + 17);
        }
      }
    }
    ctx.restore();
  }

  function rotatePoint(node) {
    const cosY = Math.cos(rotationY), sinY = Math.sin(rotationY);
    const cosX = Math.cos(rotationX), sinX = Math.sin(rotationX);
    const x1 = node.x * cosY + node.z * sinY, z1 = node.z * cosY - node.x * sinY;
    return { x: x1, y: node.y * cosX - z1 * sinX, depth: node.y * sinX + z1 * cosX };
  }

  function drawFolders(now, cx, cy) {
    if (!settings.folderNames) return;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < folders.length; i++) {
      const folder = folders[i], point = rotatePoint(folder);
      const x = cx + point.x * radius * 1.28, y = cy - point.y * radius * 1.28;
      folder.labelX = x;
      folder.labelY = y;
      folder.labelDepth = point.depth;
      if (point.depth < -.23) continue;
      const selected = activeFolder < 0 || activeFolder === i;
      const alpha = Math.max(.15, Math.min(.88, (point.depth + .5) * .9)) * (selected ? 1 : .25);
      const coreX = cx + point.x * radius * .78, coreY = cy - point.y * radius * .78;
      const halo = ctx.createRadialGradient(coreX, coreY, 0, coreX, coreY, 25 + folder.count * 1.5);
      halo.addColorStop(0, `rgba(255,255,255,${.12 * alpha})`);
      halo.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(coreX, coreY, 25 + folder.count * 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = '#e8e8ec';
      ctx.font = '600 10px Inter, Arial, sans-serif';
      ctx.fillText(folder.name, x, y);
      ctx.globalAlpha = alpha * .52;
      ctx.fillStyle = '#aaaab0';
      ctx.font = '400 8px Inter, Arial, sans-serif';
      ctx.fillText(`${folder.count} resources`, x, y + 12);
      if (selectedFolder === i) {
        ctx.globalAlpha = .8;
        ctx.strokeStyle = settings.color;
        ctx.beginPath();
        ctx.arc(x, y, 17 + Math.sin(now * .004) * 2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawCore(now, cx, cy) {
    const breathing = settings.pulse ? .985 + Math.sin(now * .0011) * .015 : 1;
    const glowRadius = Math.min(radius * .7 * settings.glowSize * breathing, Math.hypot(width, height) * .72);
    const holeRadius = Math.max(3, radius * .105 * settings.holeSize);
    if (settings.glow > 0) {
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, glowRadius));
      glow.addColorStop(0, hexAlpha(settings.color, .12 * Math.min(settings.glow, 2)));
      glow.addColorStop(.12, hexAlpha(settings.color, .065 * Math.min(settings.glow, 2)));
      glow.addColorStop(.5, hexAlpha(settings.color, .014 * Math.min(settings.glow, 2)));
      glow.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, glowRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    const diskRotation = now * .000045 * settings.diskSpeed;
    const diskWidth = holeRadius * 2.75;
    const diskHeight = holeRadius * .43;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-.12 + diskRotation);
    const diskColor = ctx.createLinearGradient(-diskWidth, 0, diskWidth, 0);
    diskColor.addColorStop(0, 'rgba(99,83,159,0)');
    diskColor.addColorStop(.18, 'rgba(107,91,178,.16)');
    diskColor.addColorStop(.36, 'rgba(159,143,214,.34)');
    diskColor.addColorStop(.49, 'rgba(218,207,239,.5)');
    diskColor.addColorStop(.58, 'rgba(222,178,150,.36)');
    diskColor.addColorStop(.78, 'rgba(127,101,176,.2)');
    diskColor.addColorStop(1, 'rgba(83,68,135,0)');
    ctx.globalAlpha = Math.min(.76, settings.diskGlow * .62);
    ctx.strokeStyle = diskColor;
    ctx.lineCap = 'round';
    ctx.shadowColor = '#8977bd';
    ctx.shadowBlur = Math.min(holeRadius * .22 * settings.diskGlow, 12);
    ctx.lineWidth = Math.max(1, holeRadius * .085);
    ctx.beginPath();
    ctx.ellipse(0, 0, diskWidth, diskHeight, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(205,194,233,.28)';
    ctx.lineWidth = Math.max(.65, holeRadius * .022);
    ctx.shadowColor = '#b7a3df';
    ctx.shadowBlur = Math.min(holeRadius * .12, 4);
    ctx.beginPath();
    ctx.arc(cx, cy, holeRadius * 1.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    const eventHorizon = ctx.createRadialGradient(cx - holeRadius * .24, cy - holeRadius * .3, holeRadius * .08, cx, cy, holeRadius);
    eventHorizon.addColorStop(0, '#050508');
    eventHorizon.addColorStop(.72, '#010102');
    eventHorizon.addColorStop(1, '#000');
    ctx.fillStyle = eventHorizon;
    ctx.beginPath();
    ctx.arc(cx, cy, holeRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-.12 + diskRotation);
    ctx.globalAlpha = Math.min(.56, settings.diskGlow * .38);
    ctx.strokeStyle = diskColor;
    ctx.shadowColor = '#a18bc9';
    ctx.shadowBlur = Math.min(holeRadius * .12 * settings.diskGlow, 6);
    ctx.lineWidth = Math.max(.75, holeRadius * .035);
    ctx.beginPath();
    ctx.ellipse(0, 0, diskWidth, diskHeight, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
    if (settings.pulse && pulseStarted) {
      const elapsed = now - pulseStarted;
      if (elapsed < 1800) {
        const phase = elapsed / 1800;
        ctx.globalAlpha = (1 - phase) * .33;
        ctx.strokeStyle = settings.color;
        ctx.lineWidth = .7;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * (.08 + phase * 1.18), 0, Math.PI * 2);
        ctx.stroke();
      } else pulseStarted = 0;
    }
    ctx.globalAlpha = 1;
  }

  function drawIdeaGlyphs(now, cx, cy) {
    if (!arrival) return;
    const dock = document.querySelector('#ideaForm');
    const startY = dock ? dock.getBoundingClientRect().top + 24 : height - 100;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 11px VSKVault, Inter, Arial, sans-serif';
    ctx.fillStyle = settings.color;
    ctx.shadowColor = settings.color;
    ctx.shadowBlur = 12 * settings.glowSize;
    const characters = Array.from(arrival.text);
    const spacing = Math.min(11, Math.max(3, Math.min(width * .82, 720) / characters.length));
    characters.forEach((character, index) => {
      const progress = (now - arrival.started - index * 16) / 1320;
      if (progress < 0 || progress > 1) return;
      const eased = 1 - Math.pow(1 - progress, 3);
      const angle = index * 2.399 + progress * 2.2;
      const orbit = radius * (.1 + (index % 8) * .075);
      const startX = width / 2 + (index - (characters.length - 1) / 2) * spacing;
      const endX = cx + Math.cos(angle) * orbit;
      const endY = cy + Math.sin(angle) * orbit * .62;
      const x = startX + (endX - startX) * eased;
      const y = startY + (endY - startY) * eased - Math.sin(progress * Math.PI) * 70;
      ctx.globalAlpha = Math.min(1, (1 - progress) * 1.8);
      ctx.fillText(character, x, y);
    });
    ctx.restore();
  }

  function draw(now) {
    raf = 0;
    if (settings.saveGpu && document.hidden) return;
    const elapsed = lastFrame ? Math.min(now - lastFrame, 50) : 16;
    lastFrame = now;
    zoom += (targetZoom - zoom) * (1 - Math.exp(-elapsed / 180));
    if (Math.abs(targetZoom - zoom) < .001) zoom = targetZoom;
    const nextDeepSpace = zoom >= 5;
    const nextNexusSpace = zoom >= 12;
    if (nextDeepSpace !== deepSpace) {
      deepSpace = nextDeepSpace;
      document.body.classList.toggle('deep-space', deepSpace);
    }
    if (nextNexusSpace !== nexusSpace) {
      nexusSpace = nextNexusSpace;
      document.body.classList.toggle('nexus-space', nexusSpace);
      resize();
    }
    document.querySelector('#deepSpaceOverlay').setAttribute('aria-hidden', String(!deepSpace || nexusSpace));
    document.querySelector('#nexusOverlay').setAttribute('aria-hidden', String(!nexusSpace));
    if (!pointerMode) {
      const frameScale = elapsed / 16.667;
      const spinRate = nexusSpace ? nexusSettings.speed / 25 : settings.spin;
      const spinEnabled = nexusSpace ? nexusSettings.turning : settings.spin > 0;
      if (spinEnabled && spinRate && !prefersReducedMotion) targetRotationY += elapsed * .000025 * spinRate;
      targetRotationX = Math.max(-1.45, Math.min(1.45, targetRotationX + rotationVelocityX * frameScale));
      targetRotationY += rotationVelocityY * frameScale;
      targetPanX += panVelocityX * frameScale;
      targetPanY += panVelocityY * frameScale;
      const damping = Math.exp(-elapsed / 330);
      rotationVelocityX *= damping;
      rotationVelocityY *= damping;
      panVelocityX *= damping;
      panVelocityY *= damping;
      if (Math.abs(rotationVelocityX) < .0001) rotationVelocityX = 0;
      if (Math.abs(rotationVelocityY) < .0001) rotationVelocityY = 0;
      if (Math.abs(panVelocityX) < .01) panVelocityX = 0;
      if (Math.abs(panVelocityY) < .01) panVelocityY = 0;
    }
    const interactionEase = 1 - Math.exp(-elapsed / (prefersReducedMotion ? 35 : 75));
    rotationX += (targetRotationX - rotationX) * interactionEase;
    rotationY += (targetRotationY - rotationY) * interactionEase;
    panX += (targetPanX - panX) * interactionEase;
    panY += (targetPanY - panY) * interactionEase;
    const introProgress = introDuration ? Math.min(1, Math.max(0, (now - introStarted) / introDuration)) : 1;
    const introEase = 1 - Math.pow(1 - introProgress, 3);
    radius = baseRadius() * zoom * (.045 + .955 * introEase);
    const cx = width / 2 + panX, cy = height * .39 + panY;
    drawBackground(now, introProgress);
    if (nexusSpace) {
      drawNexusCluster(now, introProgress);
    } else if (deepSpace) {
      drawCore(now, cx, cy);
    } else {
      drawRings(now, cx, cy);
      drawOrbitParticles(now, cx, cy);
      drawCore(now, cx, cy);
      drawNetwork(cx, cy);
      drawFolders(now, cx, cy);
      drawIdeaGlyphs(now, cx, cy);
    }
    if (introProgress < 1) {
      for (let wave = 0; wave < 3; wave++) {
        const phase = (introProgress - wave * .18) / .82;
        if (phase <= 0 || phase >= 1) continue;
        ctx.globalAlpha = (1 - phase) * .24;
        ctx.strokeStyle = settings.color;
        ctx.lineWidth = .8;
        ctx.beginPath();
        ctx.arc(cx, cy, baseRadius() * (.1 + phase * 1.35), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (selectedIndex >= 0 && !deepSpace) {
      const offset = selectedIndex * 3, node = notes[selectedIndex], pulse = 1 + Math.sin(now * .004) * .18;
      ctx.globalAlpha = .95;
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(projected[offset], projected[offset + 1], settings.nodeSize * node.size + 4 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = .3;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(projected[offset], projected[offset + 1], settings.nodeSize * node.size + 8 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    frameCount++;
    if (!fpsTime) fpsTime = now;
    if (now - fpsTime >= 500) {
      document.querySelector('#fpsValue').textContent = `${Math.round(frameCount * 1000 / (now - fpsTime))} fps`;
      frameCount = 0;
      fpsTime = now;
    }
    raf = requestAnimationFrame(draw);
  }

  function requestDraw() {
    if (!raf && width && height) raf = requestAnimationFrame(draw);
  }
  function hexAlpha(hex, alpha) {
    const value = parseInt(hex.slice(1), 16);
    return `rgba(${value >> 16},${value >> 8 & 255},${value & 255},${alpha})`;
  }
  function resizeZoom(value) {
    targetZoom = Math.max(.55, Math.min(20, value));
  }
  function zoomByWheel(deltaY) {
    resizeZoom(targetZoom * Math.exp(-deltaY * .001));
  }
  function resetView() {
    rotationX = .12;
    rotationY = .2;
    panX = 0;
    panY = 0;
    targetRotationX = rotationX;
    targetRotationY = rotationY;
    targetPanX = 0;
    targetPanY = 0;
    rotationVelocityX = rotationVelocityY = panVelocityX = panVelocityY = 0;
    zoom = 1;
    targetZoom = 1;
    selectedIndex = -1;
    selectedFolder = -1;
    focused = false;
    selectionHandler(null);
    const focusButton = document.querySelector('#focusView');
    focusButton.setAttribute('aria-pressed', 'false');
    focusButton.textContent = 'Focus (F)';
    requestDraw();
  }
  function toggleFocus() {
    focused = !focused;
    targetZoom = focused ? 1.55 : 1;
    targetPanX = 0;
    targetPanY = 0;
    panVelocityX = panVelocityY = 0;
    const focusButton = document.querySelector('#focusView');
    focusButton.setAttribute('aria-pressed', String(focused));
    focusButton.textContent = focused ? 'Unfocus (F)' : 'Focus (F)';
    requestDraw();
  }
  function zoomToOverview() {
    focused = false;
    targetZoom = 1;
    targetPanX = 0;
    targetPanY = 0;
    panVelocityX = panVelocityY = 0;
    const focusButton = document.querySelector('#focusView');
    focusButton.setAttribute('aria-pressed', 'false');
    focusButton.textContent = 'Focus (F)';
    requestDraw();
  }
  function zoomToArchive() {
    targetZoom = 8;
    requestDraw();
  }
  function resetNexusView() {
    rotationX = targetRotationX = .12;
    rotationY = targetRotationY = .2;
    panX = targetPanX = 0;
    panY = targetPanY = 0;
    rotationVelocityX = rotationVelocityY = panVelocityX = panVelocityY = 0;
    requestDraw();
  }
  function setNexusQuery(query) {
    nexusSettings.query = String(query || '');
    if (selectedIndex >= 0 && !isNexusNoteVisible(selectedIndex)) selectNote(-1);
    requestDraw();
  }
  function pulseCore() {
    if (!settings.pulse) return;
    pulseStarted = performance.now();
    requestDraw();
  }
  function pickNote(x, y) {
    let best = -1, bestDistance = 22;
    for (let i = 0; i < notes.length; i++) {
      const offset = i * 3;
      if (projected[offset + 2] < -.05) continue;
      if (activeFolder >= 0 && notes[i].folder !== activeFolder) continue;
      const distance = Math.hypot(projected[offset] - x, projected[offset + 1] - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = i;
      }
    }
    if (best >= 0) return best;
    for (let i = 0; i < folders.length; i++) {
      const folder = folders[i];
      if (folder.labelDepth > -.23 && Math.abs(folder.labelX - x) < 52 && Math.abs(folder.labelY - y) < 17) {
        return folderNodes[i][0];
      }
    }
    return -1;
  }
  function pickNexusNote(x, y) {
    let best = -1, bestDistance = Math.max(12, 14 * nexusSettings.pointSize / 100);
    if (nexusSettings.showNotes) {
      for (let i = 0; i < notes.length; i++) {
        const px = nexusProjected[i * 2], py = nexusProjected[i * 2 + 1];
        if (!Number.isFinite(px) || !Number.isFinite(py)) continue;
        const distance = Math.hypot(px - x, py - y);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = i;
        }
      }
    }
    if (best >= 0) return best;
    if (nexusSettings.showBody) {
      const groupCount = nexusSettings.groupsBy === 'type' ? 3 : folders.length;
      for (let i = 0; i < groupCount; i++) {
        const px = nexusFolderProjected[i * 2], py = nexusFolderProjected[i * 2 + 1];
        if (Number.isFinite(px) && Math.hypot(px - x, py - y) < 20) {
          for (let j = 0; j < notes.length; j++) {
            if (isNexusNoteVisible(j) && nexusGroupIndex(notes[j]) === i) return j;
          }
        }
      }
    }
    return -1;
  }
  function selectNote(index) {
    if (index < 0) {
      selectedIndex = -1;
      selectedFolder = -1;
      selectionHandler(null);
      return;
    }
    selectedIndex = index;
    selectedFolder = notes[index].folder;
    const folder = folders[selectedFolder];
    selectionHandler({
      id: notes[index].id, folder: folder.name, count: folder.count,
      index: folderNodes[selectedFolder].indexOf(index) + 1, resource: notes[index].resource
    });
  }
  function setActiveFolder(name) {
    const index = name ? folders.findIndex(folder => folder.name === name) : -1;
    if (name && index < 0) return false;
    activeFolder = index;
    nexusSettings.areaFilter = index;
    selectNote(-1);
    requestDraw();
    return true;
  }
  function animateIdea(text) {
    const started = performance.now();
    const characterCount = Array.from(text).length;
    arrival = { text, started };
    pulseStarted = started;
    requestDraw();
    const duration = Math.min(8000, Math.max(1500, (characterCount - 1) * 16 + 1380));
    return new Promise(resolve => {
      window.setTimeout(() => {
        if (arrival && arrival.started === started) arrival = null;
        requestDraw();
        resolve();
      }, duration);
    });
  }

  resize();
  new ResizeObserver(resize).observe(canvas);
  requestDraw();
  canvas.addEventListener('contextmenu', event => event.preventDefault());
  canvas.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse' && event.button !== 0 && event.button !== 2) return;
    pointerMode = event.button === 2 ? 'pan' : 'rotate';
    pointerStart = { x: event.clientX, y: event.clientY, mode: pointerMode };
    lastX = event.clientX;
    lastY = event.clientY;
    lastPointerMoveTime = event.timeStamp;
    rotationVelocityX = rotationVelocityY = panVelocityX = panVelocityY = 0;
    targetRotationX = rotationX;
    targetRotationY = rotationY;
    targetPanX = panX;
    targetPanY = panY;
    canvas.classList.toggle('dragging', pointerMode === 'rotate');
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!pointerMode) {
      if (nexusSpace) {
        const rect = canvas.getBoundingClientRect();
        const hovered = pickNexusNote(event.clientX - rect.left, event.clientY - rect.top);
        if (hovered !== hoveredNexusIndex) {
          hoveredNexusIndex = hovered;
          requestDraw();
        }
      }
      return;
    }
    const dx = event.clientX - lastX, dy = event.clientY - lastY;
    const moveScale = Math.max(.25, Math.min(3, (event.timeStamp - lastPointerMoveTime) / 16.667));
    if (pointerMode === 'rotate') {
      const deltaX = dy * .006, deltaY = dx * .006;
      targetRotationY += deltaY;
      targetRotationX = Math.max(-1.45, Math.min(1.45, targetRotationX + deltaX));
      rotationVelocityY = deltaY / moveScale * (prefersReducedMotion ? 0 : .12);
      rotationVelocityX = deltaX / moveScale * (prefersReducedMotion ? 0 : .12);
    } else {
      targetPanX += dx;
      targetPanY += dy;
      panVelocityX = dx / moveScale * (prefersReducedMotion ? 0 : .12);
      panVelocityY = dy / moveScale * (prefersReducedMotion ? 0 : .12);
    }
    lastX = event.clientX;
    lastY = event.clientY;
    lastPointerMoveTime = event.timeStamp;
  });
  const finishPointer = event => {
    if (pointerStart && pointerStart.mode === 'rotate' && Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y) < 5) {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left, y = event.clientY - rect.top;
      selectNote(nexusSpace ? pickNexusNote(x, y) : pickNote(x, y));
      if (settings.pulse) pulseStarted = performance.now();
    }
    pointerMode = '';
    pointerStart = null;
    canvas.classList.remove('dragging');
  };
  canvas.addEventListener('pointerup', finishPointer);
  canvas.addEventListener('pointercancel', () => {
    pointerMode = '';
    pointerStart = null;
    canvas.classList.remove('dragging');
  });
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    zoomByWheel(event.deltaY);
  }, { passive: false });
  canvas.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (key === 'f') { toggleFocus(); event.preventDefault(); }
    else if (key === 'r') { resetView(); event.preventDefault(); }
    else if (key === '+' || key === '=') { resizeZoom(zoom + .1); event.preventDefault(); }
    else if (key === '-') { resizeZoom(zoom - .1); event.preventDefault(); }
  });
  document.addEventListener('visibilitychange', () => {
    if (settings.saveGpu && document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else requestDraw();
  });

  return {
    settings, defaults, folders, resources: folders.flatMap(folder => folder.resources),
    resourceCount, linkCount: edges.length, nodes: notes, edges, folderNodes, nexusSettings, nexusThemes,
    setSelectionHandler: handler => { selectionHandler = handler; },
    resetView, toggleFocus, zoomToOverview, zoomToArchive, resetNexusView, zoomByWheel, pulseCore, resize,
    requestDraw, setActiveFolder, setNexusQuery, selectNexusNote: selectNote, animateIdea,
    setQuality: value => { settings.quality = value; resize(); },
    setSaveGpu: value => {
      settings.saveGpu = value;
      if (!value || !document.hidden) requestDraw();
      else if (raf) { cancelAnimationFrame(raf); raf = 0; }
    }
  };
}

function setupVaultControls(vault) {
  const customizeButton = document.querySelector('#customizeButton');
  const customizePanel = document.querySelector('#customizePanel');
  const noteCard = document.querySelector('#noteCard');
  const toast = document.querySelector('#toast');
  const aiSelector = document.querySelector('#aiSelector');
  const aiMenuButton = document.querySelector('#aiMenuButton');
  const aiMenu = document.querySelector('#aiMenu');
  const aiChoices = [...aiMenu.querySelectorAll('[data-ai-choice]')];
  const gameIdea = document.querySelector('#gameIdea');
  const ideaTextDisplay = document.querySelector('#ideaTextDisplay');
  const tokenSettingsToggle = document.querySelector('#tokenSettingsToggle');
  const tokenSettingsPanel = document.querySelector('#tokenSettingsPanel');
  const tokenKeyInput = document.querySelector('#tokenKeyInput');
  const tokenKeyForm = document.querySelector('#tokenKeyForm');
  const tokenKeyStatus = document.querySelector('#tokenKeyStatus');
  const tokenCount = document.querySelector('#tokenCount');
  const backgroundMusic = document.querySelector('#backgroundMusic');
  const backgroundMusicToggle = document.querySelector('#backgroundMusicToggle');
  const backgroundMusicStatus = document.querySelector('#backgroundMusicStatus');
  const backgroundMusicVolume = document.querySelector('#backgroundMusicVolume');
  const backgroundMusicVolumeValue = document.querySelector('#backgroundMusicVolumeValue');
  const creditModal = document.querySelector('#creditModal');
  const creditCodeInput = document.querySelector('#creditCodeInput');
  const creditRedeemForm = document.querySelector('#creditRedeemForm');
  const creditRedeemStatus = document.querySelector('#creditRedeemStatus');
  const sendIdea = document.querySelector('#sendIdea');
  const composeStatus = document.querySelector('#composeStatus');
  const promptResult = document.querySelector('#promptResult');
  const resultPrompt = document.querySelector('#resultPrompt');
  const savePromptToArchive = document.querySelector('#savePromptToArchive');
  const archiveList = document.querySelector('#archiveList');
  const archiveCount = document.querySelector('#archiveCount');
  const clearPromptArchive = document.querySelector('#clearPromptArchive');
  let selectedResource = null;
  let savedPrompts = [];
  let generatedPrompt = '';
  let submittingIdea = false;
  let toastTimer = 0;
  let previousIdea = gameIdea.value;
  let ideaTextNodes = [];
  let tokenBalance = 7n;
  let hasInfiniteTokens = false;
  const creditsEmpty = () => !hasInfiniteTokens && tokenBalance <= 0n;
  const tokenStorageKey = 'vsk-vault-token-balance-v1';
  const musicStorageKey = 'vsk-vault-background-music-v1';
  const promptArchiveStorageKey = 'vsk-vault-prompt-archive-v1';
  let musicEnabled = true;
  let musicVolume = .15;
  let autoStartAttempted = false;

  const showToast = (message, isError = false) => {
    toast.textContent = message;
    toast.classList.toggle('is-error', isError);
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2800);
  };
  const renderTokenBalance = () => {
    const balanceLabel = hasInfiniteTokens
      ? 'Unlimited credits'
      : `${tokenBalance.toLocaleString()} ${tokenBalance === 1n ? 'credit' : 'credits'}`;
    tokenCount.textContent = hasInfiniteTokens ? '∞' : balanceLabel;
    tokenCount.setAttribute('aria-label', balanceLabel);
    tokenCount.title = balanceLabel;
  };
  const saveTokenBalance = () => {
    try {
      localStorage.setItem(tokenStorageKey, hasInfiniteTokens ? 'infinite' : tokenBalance.toString());
    } catch (error) {
      showToast(`Could not save your credit balance (${error.name}). It will last this visit.`, true);
    }
  };
  try {
    const storedBalance = localStorage.getItem(tokenStorageKey);
    if (storedBalance === null) {
      saveTokenBalance();
    } else if (storedBalance === 'infinite') {
      hasInfiniteTokens = true;
    } else {
      if (!/^\d+$/.test(storedBalance)) throw new Error('Saved token balance is invalid.');
      tokenBalance = BigInt(storedBalance);
    }
  } catch (error) {
    tokenBalance = 7n;
    showToast(`Could not load your credit balance (${error.message}). Starting with 7 for this visit.`, true);
  }
  renderTokenBalance();
  const renderMusicSettings = () => {
    backgroundMusicToggle.setAttribute('aria-pressed', String(musicEnabled));
    backgroundMusicToggle.textContent = musicEnabled ? 'On' : 'Off';
    backgroundMusicVolume.value = String(Math.round(musicVolume * 100));
    backgroundMusicVolumeValue.textContent = `${backgroundMusicVolume.value}%`;
    backgroundMusic.volume = musicVolume;
    backgroundMusicVolume.disabled = false;
    backgroundMusicVolume.setAttribute('aria-valuetext', `${backgroundMusicVolume.value}%`);
  };
  const saveMusicSettings = () => {
    try {
      localStorage.setItem(musicStorageKey, JSON.stringify({ enabled: musicEnabled, volume: musicVolume }));
    } catch (error) {
      showToast(`Could not save music settings (${error.name}). They will last this visit.`, true);
    }
  };
  try {
    const savedMusicSettings = localStorage.getItem(musicStorageKey);
    if (savedMusicSettings) {
      const parsedMusicSettings = JSON.parse(savedMusicSettings);
      if (typeof parsedMusicSettings.enabled !== 'boolean' || !Number.isFinite(parsedMusicSettings.volume)) {
        throw new Error('Saved music settings are invalid.');
      }
      musicEnabled = parsedMusicSettings.enabled;
      musicVolume = Math.min(1, Math.max(.15, parsedMusicSettings.volume));
    }
  } catch (error) {
    showToast(`Could not load music settings (${error.message}). Using defaults.`, true);
  }
  renderMusicSettings();
  const startBackgroundMusic = async () => {
    if (!musicEnabled || !backgroundMusic.paused) return;
    try {
      await backgroundMusic.play();
      backgroundMusicStatus.textContent = `Playing · ${Math.round(musicVolume * 100)}% volume`;
    } catch (error) {
      backgroundMusicStatus.textContent = `Playback unavailable (${error.name}). Check assets/background.mp3.`;
      showToast(`Could not play background music (${error.name}). Check assets/background.mp3.`, true);
    }
  };
  const startMusicOnFirstInteraction = event => {
    if (!musicEnabled || autoStartAttempted) return;
    autoStartAttempted = true;
    document.removeEventListener('pointerdown', startMusicOnFirstInteraction);
    document.removeEventListener('keydown', startMusicOnFirstInteraction);
    if (event.target instanceof Element && event.target.closest('#backgroundMusicToggle')) return;
    startBackgroundMusic();
  };
  if (musicEnabled) {
    backgroundMusicStatus.textContent = 'Starts after your first interaction.';
    document.addEventListener('pointerdown', startMusicOnFirstInteraction);
    document.addEventListener('keydown', startMusicOnFirstInteraction);
  } else {
    backgroundMusicStatus.textContent = 'Music is turned off.';
  }
  backgroundMusic.addEventListener('play', () => {
    backgroundMusicStatus.textContent = `Playing · ${Math.round(musicVolume * 100)}% volume`;
  });
  backgroundMusic.addEventListener('error', () => {
    backgroundMusicStatus.textContent = 'Could not load assets/background.mp3.';
  });
  backgroundMusicToggle.addEventListener('click', () => {
    musicEnabled = !musicEnabled;
    if (musicEnabled) {
      autoStartAttempted = true;
      document.removeEventListener('pointerdown', startMusicOnFirstInteraction);
      document.removeEventListener('keydown', startMusicOnFirstInteraction);
      startBackgroundMusic();
    } else {
      backgroundMusic.pause();
      backgroundMusicStatus.textContent = 'Music is turned off.';
    }
    renderMusicSettings();
    saveMusicSettings();
  });
  backgroundMusicVolume.addEventListener('input', () => {
    musicVolume = Math.max(.15, Number(backgroundMusicVolume.value) / 100);
    renderMusicSettings();
    if (!backgroundMusic.paused) {
      backgroundMusicStatus.textContent = `Playing · ${Math.round(musicVolume * 100)}% volume`;
    }
    saveMusicSettings();
  });
  const setTokenSettingsOpen = open => {
    tokenSettingsPanel.hidden = !open;
    tokenSettingsToggle.setAttribute('aria-expanded', String(open));
    if (open) tokenKeyInput.focus();
  };
  const openCreditModal = () => {
    if (!creditsEmpty() || !creditModal.hidden) return;
    creditRedeemStatus.textContent = '';
    creditRedeemStatus.classList.remove('is-error');
    creditModal.hidden = false;
    creditCodeInput.focus();
  };
  const closeCreditModal = (focusComposer = false) => {
    creditModal.hidden = true;
    if (focusComposer && aiSelector.value && !creditsEmpty()) gameIdea.focus();
    else tokenSettingsToggle.focus();
  };
  tokenSettingsToggle.addEventListener('click', () => setTokenSettingsOpen(tokenSettingsPanel.hidden));
  document.querySelector('#closeTokenSettings').addEventListener('click', () => {
    setTokenSettingsOpen(false);
    tokenSettingsToggle.focus();
  });
  const redeemCreditCode = value => {
    const code = value.trim().toUpperCase();
    if (code === 'CLAUDEISGOOD') {
      hasInfiniteTokens = true;
      renderTokenBalance();
      saveTokenBalance();
      updateComposer();
      return { success: true, message: 'Unlimited credits unlocked (∞). Saved on this browser.' };
    }
    if (code === 'TOKENZ') {
      if (hasInfiniteTokens) return { success: true, message: 'Unlimited credits are already active.' };
      tokenBalance += 100n;
      renderTokenBalance();
      saveTokenBalance();
      updateComposer();
      return { success: true, message: '100 credits added. You can redeem this code again anytime.' };
    }
    return { success: false, message: 'That credit code is not valid.' };
  };
  const wireCreditCodeForm = (form, input, status, closeOnSuccess = false) => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const result = redeemCreditCode(input.value);
      status.textContent = result.message;
      status.classList.toggle('is-error', !result.success);
      if (!result.success) return;
      input.value = '';
      if (closeOnSuccess) closeCreditModal(true);
    });
  };
  wireCreditCodeForm(tokenKeyForm, tokenKeyInput, tokenKeyStatus);
  wireCreditCodeForm(creditRedeemForm, creditCodeInput, creditRedeemStatus, true);
  document.querySelector('#resetCredits').addEventListener('click', () => {
    tokenBalance = 7n;
    hasInfiniteTokens = false;
    renderTokenBalance();
    saveTokenBalance();
    updateComposer();
    tokenKeyStatus.textContent = 'Credits reset to 7.';
    tokenKeyStatus.classList.remove('is-error');
  });
  document.querySelector('#closeCreditModal').addEventListener('click', () => closeCreditModal());
  document.querySelector('#notNowCredits').addEventListener('click', () => closeCreditModal());
  creditModal.addEventListener('click', event => {
    if (event.target === creditModal) closeCreditModal();
  });
  const openResource = note => {
    if (!note) {
      selectedResource = null;
      noteCard.hidden = true;
      return;
    }
    selectedResource = note.resource;
    const resource = selectedResource;
    document.querySelector('#noteFolder').textContent = `${note.folder} · ${resource.type === 'model' ? 'Studio model / RBXMX' : resource.type === 'skill' ? 'Claude skill' : 'Claude prompt'}`;
    document.querySelector('#noteTitle').textContent = resource.title;
    document.querySelector('#noteDescription').textContent = resource.summary;
    document.querySelector('#noteMeta').textContent = resource.type === 'model'
      ? 'Importable Roblox XML model (.rbxmx) · Embedded server script'
      : resource.type === 'skill'
        ? `Claude Code skill · Save as .claude/skills/${resource.id}/SKILL.md`
        : `Copy-ready prompt · ${resource.tags.join(' · ')}`;
    document.querySelector('#resourcePreview').textContent = resource.preview;
    document.querySelector('#copyResource').textContent = resource.type === 'model' ? 'Copy setup notes' : resource.type === 'skill' ? 'Copy skill' : 'Copy prompt';
    document.querySelector('#downloadResource').textContent = resource.type === 'model' ? 'Download .rbxmx' : resource.type === 'skill' ? 'Download .md' : 'Download .txt';
    noteCard.hidden = false;
  };
  vault.setSelectionHandler(openResource);

  const copyText = async value => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        const copied = document.execCommand('copy');
        textarea.remove();
        if (!copied) throw new Error('Clipboard access is unavailable in this browser.');
      }
      showToast('Copied to clipboard.');
    } catch (error) {
      showToast(`Copy failed: ${error.message}`, true);
    }
  };
  const isValidSavedPrompt = entry =>
    entry && typeof entry.id === 'string' &&
    aiChoices.some(choice => choice.dataset.aiChoice === entry.assistant) &&
    typeof entry.idea === 'string' && entry.idea.trim() &&
    typeof entry.prompt === 'string' && entry.prompt &&
    Number.isFinite(entry.savedAt) && Number.isFinite(new Date(entry.savedAt).getTime());
  const restorePromptIdea = entry => {
    aiSelector.value = entry.assistant;
    aiSelector.dispatchEvent(new Event('change', { bubbles: true }));
    gameIdea.value = entry.idea;
    gameIdea.dispatchEvent(new Event('input', { bubbles: true }));
    promptResult.hidden = true;
    generatedPrompt = '';
    vault.zoomToOverview();
    window.setTimeout(() => gameIdea.focus(), 850);
  };
  const refreshArchiveSaveButton = () => {
    const alreadySaved = generatedPrompt && savedPrompts.some(entry =>
      entry.assistant === aiSelector.value &&
      entry.idea === gameIdea.value.trim() &&
      entry.prompt === generatedPrompt
    );
    savePromptToArchive.disabled = !generatedPrompt || Boolean(alreadySaved);
    savePromptToArchive.textContent = alreadySaved ? 'Already saved' : 'Save to archive';
    savePromptToArchive.classList.toggle('is-saved', Boolean(alreadySaved));
  };
  const persistPromptArchive = nextPrompts => {
    try {
      localStorage.setItem(promptArchiveStorageKey, JSON.stringify(nextPrompts));
      savedPrompts = nextPrompts;
      renderPromptArchive();
      refreshArchiveSaveButton();
      return true;
    } catch (error) {
      showToast(`Could not save your prompt archive (${error.name}). It remains available for this visit.`, true);
      return false;
    }
  };
  const renderPromptArchive = () => {
    archiveList.replaceChildren();
    archiveCount.textContent = `${savedPrompts.length} ${savedPrompts.length === 1 ? 'prompt' : 'prompts'}`;
    clearPromptArchive.disabled = savedPrompts.length === 0;
    if (!savedPrompts.length) {
      const empty = document.createElement('div');
      empty.className = 'archive-empty';
      empty.setAttribute('role', 'listitem');
      const mark = document.createElement('span');
      mark.className = 'archive-empty-mark';
      mark.textContent = '✦';
      const title = document.createElement('strong');
      title.textContent = 'Nothing collected yet';
      const hint = document.createElement('span');
      hint.textContent = 'Save a generated prompt to find it here later.';
      empty.append(mark, title, hint);
      archiveList.append(empty);
      return;
    }
    savedPrompts.forEach((entry, index) => {
      const card = document.createElement('article');
      card.className = 'archive-entry';
      card.setAttribute('role', 'listitem');
      card.style.setProperty('--entry-delay', `${Math.min(index, 8) * 35}ms`);
      const copy = document.createElement('div');
      copy.className = 'archive-entry-copy';
      const meta = document.createElement('div');
      meta.className = 'archive-entry-meta';
      const assistant = document.createElement('span');
      assistant.className = 'archive-entry-ai';
      assistant.textContent = entry.assistant;
      const savedAt = document.createElement('time');
      savedAt.dateTime = new Date(entry.savedAt).toISOString();
      savedAt.textContent = new Date(entry.savedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      meta.append(assistant, savedAt);
      const idea = document.createElement('strong');
      idea.className = 'archive-entry-idea';
      idea.textContent = entry.idea;
      idea.title = entry.idea;
      const preview = document.createElement('span');
      preview.className = 'archive-entry-preview';
      preview.textContent = entry.prompt.replace(/\s+/g, ' ').slice(0, 180);
      copy.append(meta, idea, preview);
      const actions = document.createElement('div');
      actions.className = 'archive-entry-actions';
      const useIdea = document.createElement('button');
      useIdea.className = 'archive-action primary';
      useIdea.type = 'button';
      useIdea.textContent = 'Use idea';
      useIdea.addEventListener('click', () => restorePromptIdea(entry));
      const copyPrompt = document.createElement('button');
      copyPrompt.className = 'archive-action';
      copyPrompt.type = 'button';
      copyPrompt.textContent = 'Copy prompt';
      copyPrompt.addEventListener('click', () => copyText(entry.prompt));
      const remove = document.createElement('button');
      remove.className = 'archive-action remove';
      remove.type = 'button';
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label', `Remove saved prompt: ${entry.idea.slice(0, 60)}`);
      remove.addEventListener('click', () => {
        persistPromptArchive(savedPrompts.filter(saved => saved.id !== entry.id));
      });
      actions.append(useIdea, copyPrompt, remove);
      card.append(copy, actions);
      archiveList.append(card);
    });
  };
  try {
    const storedArchive = localStorage.getItem(promptArchiveStorageKey);
    if (storedArchive !== null) {
      const parsedArchive = JSON.parse(storedArchive);
      if (!Array.isArray(parsedArchive) || parsedArchive.some(entry => !isValidSavedPrompt(entry))) {
        throw new Error('Saved prompt archive has an invalid format.');
      }
      savedPrompts = parsedArchive;
    }
  } catch (error) {
    showToast(`Could not load your prompt archive (${error.message}). Starting with an empty archive.`, true);
  }
  renderPromptArchive();
  savePromptToArchive.addEventListener('click', () => {
    if (!generatedPrompt || !gameIdea.value.trim() || !aiSelector.value) return;
    if (savedPrompts.some(entry =>
      entry.assistant === aiSelector.value &&
      entry.idea === gameIdea.value.trim() &&
      entry.prompt === generatedPrompt
    )) {
      refreshArchiveSaveButton();
      showToast('This prompt is already in your archive.');
      return;
    }
    const id = window.crypto && typeof window.crypto.randomUUID === 'function'
      ? window.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const saved = {
      id,
      assistant: aiSelector.value,
      idea: gameIdea.value.trim(),
      prompt: generatedPrompt,
      savedAt: Date.now()
    };
    if (!persistPromptArchive([saved, ...savedPrompts])) return;
    vault.pulseCore();
    showToast('Prompt saved. Zoom into the black hole to find it.');
  });
  clearPromptArchive.addEventListener('click', () => {
    if (!savedPrompts.length || !window.confirm('Clear every saved prompt from this browser? This cannot be undone.')) return;
    if (persistPromptArchive([])) showToast('Prompt archive cleared.');
  });
  document.querySelector('#returnFromArchive').addEventListener('click', () => {
    vault.zoomToOverview();
    window.setTimeout(() => (aiSelector.value ? gameIdea : aiMenuButton).focus(), 850);
  });
  document.querySelector('#returnFromNexus').addEventListener('click', () => vault.zoomToArchive());
  const downloadText = (filename, content, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Downloaded ${filename}.`);
  };
  const resourceDownload = resource => {
    if (!resource) return;
    if (resource.type === 'model') downloadText(`${resource.id}.rbxmx`, resource.modelXml, 'application/xml;charset=utf-8');
    else if (resource.type === 'skill') downloadText(`${resource.id}.md`, resource.content, 'text/markdown;charset=utf-8');
    else downloadText(`${resource.id}.txt`, resource.content, 'text/plain;charset=utf-8');
  };
  document.querySelector('#copyResource').addEventListener('click', () => {
    if (!selectedResource) return;
    copyText(selectedResource.type === 'model' ? selectedResource.setup : selectedResource.content);
  });
  document.querySelector('#downloadResource').addEventListener('click', () => resourceDownload(selectedResource));
  document.querySelector('#closeNote').addEventListener('click', () => openResource(null));
  document.querySelector('#resetView').addEventListener('click', vault.resetView);
  document.querySelector('#focusView').addEventListener('click', vault.toggleFocus);

  const settingValue = (name, value) => name === 'beads' ? String(Math.round(value)) : Number(value).toFixed(2).replace(/0$/, '');
  const refreshSettings = () => {
    for (const input of document.querySelectorAll('[data-setting]')) {
      const name = input.dataset.setting, value = vault.settings[name];
      input.value = String(value);
      const output = document.querySelector(`#${name}Value`);
      if (output) output.textContent = settingValue(name, value);
    }
    for (const button of document.querySelectorAll('[data-toggle]')) {
      const enabled = vault.settings[button.dataset.toggle];
      button.setAttribute('aria-pressed', String(enabled));
      button.textContent = enabled ? 'On' : 'Off';
    }
    for (const button of document.querySelectorAll('[data-quality]')) {
      button.setAttribute('aria-pressed', String(button.dataset.quality === vault.settings.quality));
    }
    for (const button of document.querySelectorAll('[data-color]')) {
      button.setAttribute('aria-pressed', String(button.dataset.color === vault.settings.color));
    }
  };
  for (const input of document.querySelectorAll('[data-setting]')) {
    input.addEventListener('input', () => {
      const name = input.dataset.setting;
      vault.settings[name] = Number(input.value);
      const output = document.querySelector(`#${name}Value`);
      if (output) output.textContent = settingValue(name, input.value);
      vault.requestDraw();
    });
  }
  for (const button of document.querySelectorAll('[data-toggle]')) {
    button.addEventListener('click', () => {
      const name = button.dataset.toggle;
      vault.settings[name] = !vault.settings[name];
      button.setAttribute('aria-pressed', String(vault.settings[name]));
      button.textContent = vault.settings[name] ? 'On' : 'Off';
      if (name === 'saveGpu') vault.setSaveGpu(vault.settings[name]);
      else vault.requestDraw();
    });
  }
  for (const button of document.querySelectorAll('[data-quality]')) {
    button.addEventListener('click', () => {
      vault.setQuality(button.dataset.quality);
      refreshSettings();
    });
  }
  for (const button of document.querySelectorAll('[data-color]')) {
    button.addEventListener('click', () => {
      vault.settings.color = button.dataset.color;
      refreshSettings();
      vault.requestDraw();
    });
  }
  document.querySelector('#resetSettings').addEventListener('click', () => {
    Object.assign(vault.settings, vault.defaults);
    vault.setQuality(vault.settings.quality);
    vault.setSaveGpu(vault.settings.saveGpu);
    musicEnabled = true;
    musicVolume = .15;
    renderMusicSettings();
    backgroundMusicStatus.textContent = 'Starts after your first interaction.';
    startBackgroundMusic();
    saveMusicSettings();
    refreshSettings();
  });
  customizeButton.addEventListener('click', () => {
    customizePanel.hidden = !customizePanel.hidden;
    customizeButton.setAttribute('aria-expanded', String(!customizePanel.hidden));
  });
  document.querySelector('#closeCustomize').addEventListener('click', () => {
    customizePanel.hidden = true;
    customizeButton.setAttribute('aria-expanded', 'false');
  });
  const updateComposer = () => {
    const available = Boolean(aiSelector.value) && !submittingIdea;
    const outOfCredits = creditsEmpty();
    gameIdea.disabled = !aiSelector.value || submittingIdea;
    gameIdea.readOnly = Boolean(aiSelector.value) && outOfCredits && !submittingIdea;
    gameIdea.setAttribute('aria-readonly', String(gameIdea.readOnly));
    aiSelector.disabled = submittingIdea;
    aiMenuButton.disabled = submittingIdea;
    sendIdea.disabled = !available || outOfCredits || !gameIdea.value.trim();
    document.querySelector('#ideaCount').textContent = `${gameIdea.value.length} characters`;
    document.querySelector('#aiChoiceLabel').textContent = aiSelector.value || 'Choose AI';
    aiMenuButton.setAttribute('aria-label', aiSelector.value ? `Choose AI, currently ${aiSelector.value}` : 'Choose an AI');
    aiMenuButton.title = aiSelector.value ? `Selected AI: ${aiSelector.value}` : 'Choose an AI';
    for (const choice of aiChoices) {
      choice.setAttribute('aria-pressed', String(choice.dataset.aiChoice === aiSelector.value));
    }
    if (!submittingIdea && !generatedPrompt) {
      composeStatus.textContent = aiSelector.value
        ? outOfCredits
          ? 'Out of credits · redeem a code to continue'
          : 'Enter to send · Shift+Enter for a new line'
        : 'Choose an AI to get started · Enter to generate';
    }
  };
  const closeAiMenu = () => {
    aiMenu.hidden = true;
    aiMenuButton.setAttribute('aria-expanded', 'false');
  };
  aiMenuButton.addEventListener('click', () => {
    const opening = aiMenu.hidden;
    aiMenu.hidden = !opening;
    aiMenuButton.setAttribute('aria-expanded', String(opening));
  });
  for (const choice of aiChoices) {
    choice.addEventListener('click', () => {
      aiSelector.value = choice.dataset.aiChoice;
      aiSelector.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  document.addEventListener('pointerdown', event => {
    if (!aiMenu.hidden && !aiMenu.contains(event.target) && !aiMenuButton.contains(event.target)) closeAiMenu();
    if (!tokenSettingsPanel.hidden && !tokenSettingsPanel.contains(event.target) && !tokenSettingsToggle.contains(event.target)) {
      setTokenSettingsOpen(false);
    }
  });
  aiSelector.addEventListener('change', () => {
    promptResult.hidden = true;
    generatedPrompt = '';
    closeAiMenu();
    updateComposer();
    if (aiSelector.value && !creditsEmpty()) gameIdea.focus();
  });
  gameIdea.addEventListener('focus', () => {
    if (creditsEmpty()) openCreditModal();
  });
  gameIdea.addEventListener('click', () => {
    if (creditsEmpty()) openCreditModal();
  });
  gameIdea.addEventListener('beforeinput', event => {
    if (!creditsEmpty()) return;
    event.preventDefault();
    openCreditModal();
  });
  gameIdea.addEventListener('paste', event => {
    if (!creditsEmpty()) return;
    event.preventDefault();
    openCreditModal();
  });
  const renderIdeaText = (previousCharacters, currentCharacters, insertedStart, insertedEnd) => {
    const suffixLength = currentCharacters.length - insertedEnd;
    const oldMiddleEnd = previousCharacters.length - suffixLength;
    const suffixNodes = suffixLength ? ideaTextNodes.slice(-suffixLength) : [];
    for (const node of ideaTextNodes.slice(insertedStart, oldMiddleEnd)) node.remove();
    const insertedNodes = [];
    let delayIndex = 0;
    for (const character of currentCharacters.slice(insertedStart, insertedEnd)) {
      const letter = document.createElement('span');
      letter.className = 'idea-character';
      letter.textContent = character;
      if (character !== '\n' && character !== '\r' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        letter.classList.add('idea-enter');
        letter.style.setProperty('--letter-delay', `${Math.min(delayIndex++ * 14, 154)}ms`);
        letter.addEventListener('animationend', () => letter.classList.remove('idea-enter'), { once: true });
      }
      ideaTextDisplay.insertBefore(letter, suffixNodes[0] || null);
      insertedNodes.push(letter);
    }
    ideaTextNodes = [
      ...ideaTextNodes.slice(0, insertedStart),
      ...insertedNodes,
      ...suffixNodes
    ];
    ideaTextDisplay.scrollTop = gameIdea.scrollTop;
    ideaTextDisplay.scrollLeft = gameIdea.scrollLeft;
  };
  gameIdea.addEventListener('scroll', () => {
    ideaTextDisplay.scrollTop = gameIdea.scrollTop;
    ideaTextDisplay.scrollLeft = gameIdea.scrollLeft;
  });
  gameIdea.addEventListener('input', () => {
    const previousCharacters = Array.from(previousIdea);
    const currentCharacters = Array.from(gameIdea.value);
    let prefix = 0;
    while (prefix < previousCharacters.length && prefix < currentCharacters.length && previousCharacters[prefix] === currentCharacters[prefix]) prefix++;
    let suffix = 0;
    while (
      suffix < previousCharacters.length - prefix &&
      suffix < currentCharacters.length - prefix &&
      previousCharacters[previousCharacters.length - suffix - 1] === currentCharacters[currentCharacters.length - suffix - 1]
    ) suffix++;
    const insertedStart = prefix;
    const insertedEnd = currentCharacters.length - suffix;
    renderIdeaText(previousCharacters, currentCharacters, insertedStart, insertedEnd);
    previousIdea = gameIdea.value;
    generatedPrompt = '';
    refreshArchiveSaveButton();
    updateComposer();
    promptResult.hidden = true;
  });
  gameIdea.addEventListener('keydown', event => {
    if (creditsEmpty() && !submittingIdea &&
      (event.key.length === 1 || event.key === 'Backspace' || event.key === 'Delete' || event.key === 'Enter')) {
      event.preventDefault();
      openCreditModal();
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      document.querySelector('#ideaForm').requestSubmit();
    }
  });
  const aiGuidance = {
    Claude: 'Implement the Roblox request directly. Return the solution, not another prompt.',
    ChatGPT: 'Give a direct, practical answer tailored to the request, with code or design details as appropriate.',
    Gemini: 'Lead with the most useful request-specific solution and keep the scope focused.',
    'Other AI': 'Give one practical solution tailored to the request and avoid unrelated additions.'
  };
  const taskRules = [
    {
      title: 'Cutscene, UI & collision fixes',
      pattern: /^(?=[\s\S]*\bcutscene\b)(?=[\s\S]*\bleft\b)(?=[\s\S]*\b(?:ui|interface|hud)\b)(?=[\s\S]*\b(?:islands?|water|fall(?:ing)?)\b)/i,
      instructions: `Repair the three specific bugs in the existing Roblox Studio game. Inspect its actual Explorer hierarchy, scripts, UI, and island geometry first; do not generate a replacement game or assume project paths.
1. Main-menu cutscene movement: stop player movement and jump while the menu cutscene is active. Restore controls reliably when the cutscene ends, is skipped, or the character respawns. Do not leave the character anchored or controls disabled afterward.
2. Left-side UI: repair or remake the existing left-side interface in place. Preserve its intended buttons and behavior, prevent duplicate ScreenGuis, and make it scale correctly across desktop and mobile layouts.
3. Middle-island water: trace why the player falls through the middle islands and fix the relevant floor/collision setup. Check CanCollide, anchoring, collision groups, and mesh/terrain collision settings. Do not enable collision on unrelated decorative water or add a broad invisible floor that hides the actual fault.
Keep the changes limited to these bugs. Use the project's existing code and exact script paths; provide complete replacement files only where needed, explain any Studio property changes, and test cutscene start/end/skip/respawn, left-UI interaction and screen sizes, and walking/jumping across the middle islands. If the project files are unavailable, state what files or screenshots are needed instead of inventing a hierarchy or claiming the game was edited or tested.`
    },
    {
      title: 'Bug fix',
      pattern: /\b(fix|bug(?:s|gy)?|broken|not working|doesn't work|glitch(?:es)?|error)\b/i,
      instructions: `Diagnose and fix only the problem described in the request. Start by identifying the likely failing behavior and the relevant existing Roblox objects or scripts; do not replace unrelated systems or guess project paths. If project files or reproduction details are missing, clearly say what is needed and give a safe, focused diagnostic checklist rather than claiming the cause is certain. Provide the smallest complete code or Studio-property change that addresses the cause, then include a normal test and a relevant edge-case test.`
    },
    {
      title: 'Shift-to-sprint system',
      pattern: /\b(sprint(?:ing)?|walkspeed|walk speed)\b|(?=[\s\S]*\bshift\b)(?=[\s\S]*\b(?:run|faster|speed)\b)/i,
      instructions: `Build the requested sprint behavior, not a full movement or stamina system.
- Default to hold-to-sprint: pressing LeftShift starts sprinting and releasing it restores walking. Support RightShift only if that fits the request.
- Use clearly named, configurable walk and sprint speeds. Reuse an existing movement system if one is present; do not overwrite unrelated speed modifiers.
- Keep keyboard input on the client. If the server controls movement speed, send only the sprint intent and validate the player, character, Humanoid, and allowed state on the server. Never accept a speed value from the client.
- Cleanly stop sprinting on key release, death, respawn, character removal, or when input focus is in a text box. Do not add stamina, toggle mode, animations, camera effects, or mobile controls unless requested.
- Give the exact Explorer paths, full scripts, setup steps, and tests for press/release, respawn, and invalid or repeated requests.`
    },
    {
      title: 'Grappling hook system',
      pattern: /\b(?:grapple|grappling)(?:[\s-]?hook)?\b/i,
      instructions: `Build a simple, complete grappling-hook system that follows the user's requested controls and visuals.
- Use the key the user requested; default to hold Q if they did not name a key. Pressing starts one grapple, and releasing immediately cancels it and stops pulling.
- Aim at a real BasePart using the project's existing targeting convention; if none exists, use a camera raycast through the mouse/crosshair. Set a clear maximum range and reject blocked, out-of-range, or invalid targets.
- On a valid hit, show a small black, non-colliding circular grapple head/marker moving to and attaching at the hit point, plus a visible tether from the character. Keep the requested simple visual; do not add damage or a weapon system.
- Pull the character toward the anchor smoothly using configurable force/speed, without teleporting or pushing through the part. Keep input and local visual effects on the client; validate the target and control the actual pull on the server. Never trust a client-provided target position or force.
- Clean up the tether, marker, constraints/forces, and active state on key release, failed grapple, target removal, death, respawn, or character removal. Ignore duplicate start requests while a grapple is active.
- If project files are not provided, label suggested Explorer paths and any assumptions. Include full scripts, setup for any RemoteEvent/anchor tagging, and tests for a valid target, release, blocked/out-of-range target, and respawn. Do not add stamina, upgrades, cooldowns, or unrelated movement features unless requested.`
    },
    {
      title: 'Playable game prototype',
      pattern: /\b(?:obby|tycoon|simulator|survival|horror|roleplay|rpg|racing|adventure)\b|\b(?:make|create|build|design|develop)\b(?:\s+\w+){0,4}\s+\bgame\b/i,
      instructions: `Turn the requested game idea into one small, playable Roblox Studio prototype built around the exact theme and mechanics the user named.
- Start with the core player loop and one clear first milestone. Treat named mechanics as requirements, not suggestions.
- Give a compact Explorer hierarchy and complete Luau for the playable loop; do not generate a generic game template or unrelated menus, monetization, data saving, or extra systems.
- Keep shared game state and rewards server-authoritative, with client scripts for input and presentation.
- For an obby, make the requested course playable and implement checkpoints that update on contact and return the player to the latest checkpoint after a fall or respawn. Do not add saving across sessions unless requested.
- Include concise Studio setup, a normal playtest, and an edge-case test. If the idea is too broad for one response, state the chosen first milestone and keep it faithful to the request.`
    },
    {
      title: 'Viewmodel system',
      pattern: /\bview[\s-]?model\b|\bfirst[\s-]?person(?: arms?)?\b|\bfps arms\b/i,
      instructions: `Build a simple first-person Roblox viewmodel, not a full weapon system.
- Put a Viewmodel Model in ReplicatedStorage and a LocalScript at StarterPlayer/StarterPlayerScripts/ViewmodelController.client.lua.
- Explain the required model hierarchy and PrimaryPart, then provide the complete LocalScript.
- Clone the model locally under the player's CurrentCamera and position it relative to the camera with Model:PivotTo after the camera updates (BindToRenderStep at Camera priority + 1).
- Keep it visual and client-only: no RemoteEvents, damage, firing, or inventory unless requested.
- Handle a missing camera/model, character respawn, camera replacement, and clean up/unbind the old viewmodel.
- If hiding the real character arms is needed, use LocalTransparencyModifier and restore it during cleanup.
- Keep the requested version simple; do not add sway, recoil, aiming, or animations unless asked.`
    },
    {
      title: 'Inventory system',
      pattern: /\b(inventory|backpack|item storage|hotbar)\b/i,
      instructions: `Implement only the requested inventory feature. Define the item data shape and Explorer hierarchy. Keep inventory ownership and item grants on the server; validate every client request and replicate only the state the UI needs. Include the client UI/input path, full Luau scripts, and tests for full inventory, invalid item requests, and respawn.`
    },
    {
      title: 'Player data saving',
      pattern: /\b(save|saving|datastore|data store|persist|player data)\b/i,
      instructions: `Implement the requested persistence feature using Roblox DataStoreService appropriately. Keep data access server-side, define a versioned schema, handle failed loads/saves without overwriting good data, and cover player departure and shutdown. Provide full scripts and a Studio test plan; clearly flag any live-publishing requirements.`
    },
    {
      title: 'Combat system',
      pattern: /\b(weapon|gun|shoot|combat|damage|melee)\b/i,
      instructions: `Implement only the requested combat mechanic. Keep input and effects responsive on the client, but validate hit, range, cooldown, and damage on the server. Do not trust client-supplied damage or targets. Give exact Explorer paths, full Luau scripts, setup steps, and tests for misses, cooldowns, and invalid requests.`
    },
    {
      title: 'Round system',
      pattern: /\b(round|matchmaking|intermission|arena)\b/i,
      instructions: `Implement the requested round flow as a server-owned state machine with explicit states, timers, player join/leave handling, and cleanup. Keep UI updates client-side and derived from replicated state. Provide exact Explorer paths, complete Luau code, and tests for too few players, player departure, and round completion.`
    },
    {
      title: 'Roblox UI',
      pattern: /\b(gui|interface|menu|hud|screen.?gui|user interface)\b/i,
      instructions: `Implement the requested Roblox UI and connect it to working behavior. Give the ScreenGui hierarchy and full client Luau, support responsive sizing and touch-friendly controls, and keep any game-state changes validated by the server. Include empty/error states only where relevant and test at small and large viewport sizes.`
    }
  ];
  const createGamePrompt = (assistant, idea) => {
    const rule = taskRules.find(item => item.pattern.test(idea));
    const taskTitle = rule ? rule.title : 'Custom Roblox request';
    const requirements = rule
      ? rule.instructions
      : `Treat the exact request as the source of truth. Extract each named feature, behavior, constraint, and requested deliverable, then make the answer specific to those details; do not fall back to a generic Roblox plan just because no named template matches. Decide whether the user wants an implementation, a bug fix, design/content, or another deliverable, and use the appropriate response format. Implement a specific feature directly; scope a broad game idea to one playable first milestone. Preserve explicit constraints, state only assumptions that affect correctness, and keep unrelated systems out.`;
    return {
      title: taskTitle,
      text: `${aiGuidance[assistant]}

Roblox Studio request (preserve its details; do not replace it with a generic example):
${idea}

Request focus: ${taskTitle}

Focused requirements for this request:
${requirements}

Answer the user's actual request:
- Match the deliverable to the request. For implementation, give the needed Explorer hierarchy, exact script paths, and complete paste-ready Luau. For design or planning requests, give actionable details without inventing code they did not ask for.
- For every request, including new topics with no matching template, start with a concise section titled "What this needs". Derive it from the user's exact request: identify the relevant player actions/inputs, Roblox objects or data/state, behavior, client/server responsibilities, requested visuals or feedback, cleanup/lifecycle, and likely failure or edge cases. Explain how the applicable pieces fit together; include only what matters for this request, not a generic checklist.
- Preserve unusual details and constraints from the request. If an essential detail is missing, make a clearly labeled reasonable assumption and proceed; ask a question only when the missing choice prevents a correct solution.
- After that breakdown, deliver the requested implementation or other deliverable. For implementation, connect each needed component to its exact Explorer path and complete code. For design or planning requests, adapt the breakdown to the requested output rather than inventing scripts.
- Use existing project conventions and files when provided. If project context is missing, state only necessary assumptions and label suggested paths as suggestions; never pretend to have inspected or changed the project.
- Explain brief setup steps and include focused tests for the requested behavior, including a relevant edge case.
- Respect Roblox client/server boundaries. Do not add unrelated systems, hide code behind placeholders, or claim the user's game was edited or tested.`
    };
  };
  document.querySelector('#ideaForm').addEventListener('submit', async event => {
    event.preventDefault();
    const assistant = aiSelector.value;
    const idea = gameIdea.value.trim();
    if (!assistant) {
      showToast('Choose an AI before entering a request.', true);
      aiMenu.hidden = false;
      aiMenuButton.setAttribute('aria-expanded', 'true');
      aiChoices[0].focus();
      return;
    }
    if (!idea) {
      showToast('Describe the Roblox feature, system, or game you want to build.', true);
      gameIdea.focus();
      return;
    }
    if (creditsEmpty()) {
      openCreditModal();
      return;
    }
    submittingIdea = true;
    aiSelector.disabled = true;
    generatedPrompt = '';
    refreshArchiveSaveButton();
    promptResult.hidden = true;
    updateComposer();
    composeStatus.textContent = `Building a request-specific prompt for ${assistant}…`;
    await vault.animateIdea(idea);
    const prompt = createGamePrompt(assistant, idea);
    generatedPrompt = prompt.text;
    refreshArchiveSaveButton();
    if (!hasInfiniteTokens) tokenBalance -= 1n;
    renderTokenBalance();
    saveTokenBalance();
    document.querySelector('#resultTitle').textContent = `Your ${assistant} ${prompt.title} prompt is ready`;
    document.querySelector('#resultLabel').textContent = `Copy into ${assistant} for an answer · this page does not call an AI service`;
    resultPrompt.textContent = generatedPrompt;
    promptResult.hidden = false;
    submittingIdea = false;
    composeStatus.textContent = creditsEmpty()
      ? 'Out of credits · redeem a code to continue'
      : `Specific prompt ready for ${assistant} · edit your request to try another`;
    updateComposer();
  });
  document.querySelector('#copyResult').addEventListener('click', () => {
    if (generatedPrompt) copyText(generatedPrompt);
  });
  document.querySelector('#downloadResult').addEventListener('click', () => {
    if (generatedPrompt) downloadText('vsk-roblox-game-prompt.txt', generatedPrompt, 'text/plain;charset=utf-8');
  });
  document.querySelector('#closeResult').addEventListener('click', () => { promptResult.hidden = true; });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented) return;
    const target = event.target;
    if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target instanceof HTMLButtonElement) {
      if (event.key === 'Escape') target.blur();
      else return;
    }
    if (event.key === '/') {
      event.preventDefault();
      if (aiSelector.value) gameIdea.focus();
      else {
        aiMenu.hidden = false;
        aiMenuButton.setAttribute('aria-expanded', 'true');
        aiChoices[0].focus();
      }
    } else if (event.key.toLowerCase() === 'f') vault.toggleFocus();
    else if (event.key.toLowerCase() === 'r') vault.resetView();
    else if (event.key === 'Escape') {
      if (!creditModal.hidden) {
        closeCreditModal();
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (!tokenSettingsPanel.hidden) {
        setTokenSettingsOpen(false);
        tokenSettingsToggle.focus();
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      if (!aiMenu.hidden) {
        closeAiMenu();
        aiMenuButton.focus();
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }
      openResource(null);
      customizePanel.hidden = true;
      customizeButton.setAttribute('aria-expanded', 'false');
      promptResult.hidden = true;
    }
  });
  updateComposer();
  refreshSettings();
}

function setupNexusControls(vault) {
  const settings = vault.nexusSettings;
  const sidebar = document.querySelector('#nexusSidebar');
  const config = document.querySelector('#nexusConfig');
  const search = document.querySelector('#nexusSearch');
  const folderList = document.querySelector('#nexusFolderList');
  const topNodes = document.querySelector('#nexusTopNodes');
  const scanStats = document.querySelector('#nexusScanStats');
  const themeButtons = [...document.querySelectorAll('[data-nexus-theme]')];
  const formButtons = [...document.querySelectorAll('[data-nexus-form]')];
  const colorButtons = [...document.querySelectorAll('[data-nexus-color]')];
  const settingsInputs = [...document.querySelectorAll('[data-nexus-setting]')];
  const switches = [...document.querySelectorAll('[data-nexus-toggle]')];

  const visibleResources = () => vault.nodes
    .map((note, index) => ({ note, index }))
    .filter(({ note }) => (
      (settings.areaFilter < 0 || note.folder === settings.areaFilter) &&
      (!settings.query || `${note.resource.title} ${note.resource.summary} ${vault.folders[note.folder].name}`.toLowerCase().includes(settings.query.trim().toLowerCase()))
    ));

  const refreshSettings = () => {
    for (const button of themeButtons) button.setAttribute('aria-pressed', String(button.dataset.nexusTheme === settings.theme));
    for (const button of formButtons) button.setAttribute('aria-pressed', String(button.dataset.nexusForm === settings.form));
    for (const button of colorButtons) button.setAttribute('aria-pressed', String(settings.colorBy === 'custom' && button.dataset.nexusColor === settings.color));
    for (const button of switches) button.setAttribute('aria-checked', String(Boolean(settings[button.dataset.nexusToggle])));
    document.querySelector('#nexusGroupBy').value = settings.groupsBy;
    document.querySelector('#nexusColorBy').value = settings.colorBy;
    for (const input of settingsInputs) {
      const name = input.dataset.nexusSetting;
      input.value = String(settings[name]);
      document.querySelector(`#nexus${name[0].toUpperCase()}${name.slice(1)}Value`).textContent = `${settings[name]}%`;
    }
  };

  const renderSidebar = () => {
    const visible = visibleResources();
    const visibleIndexes = new Set(visible.map(item => item.index));
    const visibleEdges = vault.edges.filter(([a, b]) => visibleIndexes.has(a) && visibleIndexes.has(b));
    const degree = new Array(vault.nodes.length).fill(0);
    for (const [a, b] of vault.edges) {
      if (visibleIndexes.has(a) && visibleIndexes.has(b)) {
        degree[a]++;
        degree[b]++;
      }
    }

    document.querySelector('#nexusGraphCounts').textContent = `${visible.length} notes · ${visibleEdges.length} links`;
    document.querySelector('#nexusAreaCount').textContent = `${vault.folders.filter((folder, index) =>
      vault.nodes.some((note, noteIndex) => visibleIndexes.has(noteIndex) && note.folder === index)
    ).length} areas`;
    document.querySelector('#nexusNoteCount').textContent = String(visible.length);
    document.querySelector('#nexusLinkCount').textContent = String(visibleEdges.length);
    document.querySelector('#nexusAverageLinks').textContent = visible.length
      ? (visibleEdges.length * 2 / visible.length).toFixed(1)
      : '0.0';

    folderList.replaceChildren();
    vault.folders.forEach((folder, index) => {
      const count = visible.filter(({ note }) => note.folder === index).length;
      const button = document.createElement('button');
      button.className = 'nexus-folder-button';
      button.type = 'button';
      button.dataset.nexusFolderIndex = String(index);
      button.setAttribute('aria-pressed', String(settings.areaFilter === index));
      button.style.setProperty('--folder-color', vault.nexusThemes[settings.theme][index % vault.nexusThemes[settings.theme].length]);
      const dot = document.createElement('span');
      dot.className = 'nexus-folder-dot';
      const name = document.createElement('span');
      name.textContent = folder.name;
      const total = document.createElement('strong');
      total.textContent = String(count);
      button.append(dot, name, total);
      folderList.append(button);
    });

    topNodes.replaceChildren();
    visible
      .sort((a, b) => degree[b.index] - degree[a.index])
      .slice(0, 5)
      .forEach(({ note, index }, rank) => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        button.className = 'nexus-top-resource';
        button.type = 'button';
        button.dataset.nexusResourceIndex = String(index);
        const position = document.createElement('span');
        position.className = 'nexus-top-rank';
        position.textContent = String(rank + 1);
        const title = document.createElement('strong');
        title.textContent = note.resource.title;
        const links = document.createElement('small');
        links.textContent = String(degree[index]);
        button.append(position, title, links);
        item.append(button);
        topNodes.append(item);
      });

    const unlinked = visible.filter(({ index }) => degree[index] === 0).length;
    const busiest = vault.folders
      .map((folder, index) => ({ name: folder.name, count: visible.filter(({ note }) => note.folder === index).length }))
      .sort((a, b) => b.count - a.count)[0];
    document.querySelector('#nexusInsight').textContent = visible.length
      ? `${visible.length} resources mapped${busiest && busiest.count ? ` · ${busiest.name} is the largest area` : ''}${unlinked ? ` · ${unlinked} unlinked` : ' · all connected'}.`
      : 'No matches. Clear the search or choose a different area.';
  };

  search.addEventListener('input', () => {
    vault.setNexusQuery(search.value);
    renderSidebar();
  });
  folderList.addEventListener('click', event => {
    const button = event.target.closest('[data-nexus-folder-index]');
    if (!button) return;
    const index = Number(button.dataset.nexusFolderIndex);
    vault.setActiveFolder(settings.areaFilter === index ? null : vault.folders[index].name);
    renderSidebar();
  });
  topNodes.addEventListener('click', event => {
    const button = event.target.closest('[data-nexus-resource-index]');
    if (button) vault.selectNexusNote(Number(button.dataset.nexusResourceIndex));
  });
  for (const button of themeButtons) {
    button.addEventListener('click', () => {
      settings.theme = button.dataset.nexusTheme;
      refreshSettings();
      renderSidebar();
      vault.requestDraw();
    });
  }
  for (const button of formButtons) {
    button.addEventListener('click', () => {
      settings.form = button.dataset.nexusForm;
      refreshSettings();
      vault.requestDraw();
    });
  }
  for (const button of colorButtons) {
    button.addEventListener('click', () => {
      settings.color = button.dataset.nexusColor;
      settings.colorBy = 'custom';
      refreshSettings();
      vault.requestDraw();
    });
  }
  for (const input of settingsInputs) {
    input.addEventListener('input', () => {
      settings[input.dataset.nexusSetting] = Number(input.value);
      refreshSettings();
      vault.requestDraw();
    });
  }
  for (const button of switches) {
    button.addEventListener('click', () => {
      const name = button.dataset.nexusToggle;
      settings[name] = !settings[name];
      refreshSettings();
      vault.requestDraw();
    });
  }
  document.querySelector('#nexusGroupBy').addEventListener('change', event => {
    settings.groupsBy = event.target.value;
    renderSidebar();
    vault.requestDraw();
  });
  document.querySelector('#nexusColorBy').addEventListener('change', event => {
    settings.colorBy = event.target.value;
    refreshSettings();
    vault.requestDraw();
  });
  document.querySelector('#nexusReset').addEventListener('click', vault.resetNexusView);
  document.querySelector('#nexusResetAll').addEventListener('click', () => {
    Object.assign(settings, {
      theme: 'aurora', form: 'galaxy', brain: 48, spread: 54, groupsBy: 'folder',
      colorBy: 'area', color: '#8de8ff', showBody: true, showNotes: true,
      showLabels: true, allLinks: false, turning: true, speed: 46, pointSize: 100,
      query: '', areaFilter: -1
    });
    search.value = '';
    vault.setNexusQuery('');
    vault.setActiveFolder(null);
    vault.resetNexusView();
    refreshSettings();
    renderSidebar();
  });

  const updateConfigVisibility = visible => {
    config.hidden = !visible;
    document.querySelector('#nexusViewToggle').setAttribute('aria-expanded', String(visible));
  };
  document.querySelector('#nexusViewToggle').addEventListener('click', () => updateConfigVisibility(config.hidden));
  document.querySelector('#nexusConfigClose').addEventListener('click', () => updateConfigVisibility(false));
  document.querySelector('#nexusSidebarToggle').addEventListener('click', event => {
    const open = sidebar.classList.toggle('is-open');
    event.currentTarget.setAttribute('aria-pressed', String(open));
  });
  document.querySelector('#nexusSidebarClose').addEventListener('click', () => {
    sidebar.classList.remove('is-open');
    document.querySelector('#nexusSidebarToggle').setAttribute('aria-pressed', 'false');
  });
  document.querySelector('#nexusScanToggle').addEventListener('click', event => {
    const hidden = !scanStats.hidden;
    scanStats.hidden = hidden;
    event.currentTarget.textContent = hidden ? 'Show' : 'Hide';
    event.currentTarget.setAttribute('aria-expanded', String(!hidden));
  });

  refreshSettings();
  renderSidebar();
}

function setupVaultTabs(vault) {
  const builtins = [
    { id: 'vault', name: 'VSK Vault', folder: '', builtin: true },
    ...vault.folders.map((folder, index) => ({ id: `galaxy-${index}`, name: folder.name, folder: folder.name, builtin: true }))
  ];
  const storageKey = 'vsk-vault-views-v1';
  const panel = document.querySelector('#viewsPanel');
  const toggle = document.querySelector('#viewsToggle');
  const list = document.querySelector('#viewList');
  const form = document.querySelector('#viewForm');
  const nameInput = document.querySelector('#viewNameInput');
  const folderSelect = document.querySelector('#viewFolderSelect');
  const formError = document.querySelector('#viewFormError');
  const storageMessage = document.querySelector('#storageMessage');
  const stats = document.querySelector('#vaultStats');
  let views = builtins.map(view => ({ ...view }));
  let activeId = 'vault';

  folderSelect.replaceChildren(new Option('All galaxies', ''));
  for (const folder of vault.folders) folderSelect.add(new Option(folder.name, folder.name));
  const showStorageMessage = message => {
    storageMessage.textContent = message;
    storageMessage.hidden = !message;
  };
  const save = () => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ views, activeId }));
      showStorageMessage('');
    } catch (error) {
      showStorageMessage(`Could not save views (${error.name}). They will last for this visit.`);
    }
  };
  const load = () => {
    let stored;
    try {
      stored = localStorage.getItem(storageKey);
    } catch (error) {
      showStorageMessage(`Could not load saved views (${error.name}). Default views are available.`);
      return;
    }
    if (!stored) return;
    try {
      const saved = JSON.parse(stored);
      if (!Array.isArray(saved.views)) throw new Error('Saved view list is not valid.');
      const allowedFolders = new Set(vault.folders.map(folder => folder.name));
      const custom = saved.views.filter(view => view && view.builtin !== true);
      const names = new Set(builtins.map(view => view.name.toLowerCase()));
      const ids = new Set(builtins.map(view => view.id));
      for (const view of custom) {
        if (typeof view.id !== 'string' || typeof view.name !== 'string' || typeof view.folder !== 'string' ||
          !view.name.trim() || view.name.length > 28 || (view.folder && !allowedFolders.has(view.folder)) ||
          ids.has(view.id) || names.has(view.name.trim().toLowerCase())) {
          throw new Error('Saved views contain invalid or duplicate entries.');
        }
        ids.add(view.id);
        names.add(view.name.trim().toLowerCase());
      }
      views = [...builtins.map(view => ({ ...view })), ...custom.map(view => ({
        id: view.id, name: view.name.trim(), folder: view.folder, builtin: false
      }))];
      if (views.some(view => view.id === saved.activeId)) activeId = saved.activeId;
    } catch (error) {
      views = builtins.map(view => ({ ...view }));
      activeId = 'vault';
      showStorageMessage(`Could not restore saved views (${error.message}). Default views are available.`);
    }
  };
  const activeView = () => views.find(view => view.id === activeId) || views[0];
  const applyView = () => {
    const view = activeView();
    activeId = view.id;
    vault.setActiveFolder(view.folder);
    const folder = vault.folders.find(item => item.name === view.folder);
    stats.textContent = folder
      ? `${folder.name} · ${folder.count} resources · ${vault.linkCount} links`
      : `${vault.resourceCount} resources · ${vault.folders.length} galaxies · ${vault.linkCount} links`;
    list.replaceChildren();
    for (const item of views) {
      const row = document.createElement('div');
      row.className = 'view-item';
      row.setAttribute('role', 'listitem');
      const select = document.createElement('button');
      select.type = 'button';
      select.className = 'view-select';
      select.setAttribute('aria-pressed', String(item.id === activeId));
      const dot = document.createElement('span');
      dot.className = 'view-dot';
      dot.setAttribute('aria-hidden', 'true');
      const copy = document.createElement('span');
      copy.className = 'view-copy';
      const title = document.createElement('strong');
      title.textContent = item.name;
      const subtitle = document.createElement('small');
      subtitle.textContent = item.folder || 'All galaxies';
      copy.append(title, subtitle);
      select.append(dot, copy);
      select.addEventListener('click', () => { activeId = item.id; applyView(); save(); });
      row.appendChild(select);
      if (!item.builtin) {
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'view-remove';
        remove.textContent = '×';
        remove.setAttribute('aria-label', `Remove ${item.name} view`);
        remove.addEventListener('click', () => {
          views = views.filter(viewItem => viewItem.id !== item.id);
          if (activeId === item.id) activeId = 'vault';
          applyView();
          save();
        });
        row.appendChild(remove);
      }
      list.appendChild(row);
    }
  };
  const setPanelOpen = open => {
    panel.hidden = !open;
    toggle.setAttribute('aria-pressed', String(open));
    toggle.setAttribute('aria-label', open ? 'Hide Vault views' : 'Show Vault views');
  };
  const showForm = () => {
    form.hidden = false;
    formError.hidden = true;
    formError.textContent = '';
    nameInput.focus();
  };

  load();
  setPanelOpen(false);
  applyView();
  toggle.addEventListener('click', () => setPanelOpen(panel.hidden));
  document.querySelector('#closeViews').addEventListener('click', () => setPanelOpen(false));
  document.querySelector('#addViewButton').addEventListener('click', showForm);
  document.querySelector('#newViewShortcut').addEventListener('click', () => { setPanelOpen(true); showForm(); });
  document.querySelector('#cancelView').addEventListener('click', () => {
    form.hidden = true;
    formError.hidden = true;
    nameInput.value = '';
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const name = nameInput.value.trim(), folder = folderSelect.value;
    if (!name) {
      formError.textContent = 'Enter a name for this view.';
      formError.hidden = false;
      nameInput.focus();
      return;
    }
    if (views.some(view => view.name.toLowerCase() === name.toLowerCase())) {
      formError.textContent = 'A view with that name already exists.';
      formError.hidden = false;
      nameInput.focus();
      return;
    }
    views.push({ id: `custom-${Date.now().toString(36)}`, name, folder, builtin: false });
    activeId = views[views.length - 1].id;
    form.hidden = true;
    nameInput.value = '';
    applyView();
    save();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) setPanelOpen(false);
  });
}
