import { useEffect, useRef, useState } from 'react';
import type { Agent, Building, InterventionKind, Overlay, World } from '../simulation/types';
interface Props {
    world: World;
    selectedId: number | null;
    onSelect: (id: number | null) => void;
    tool: InterventionKind | null;
    onIntervene: (kind: InterventionKind, x: number, y: number) => void;
    overlay: Overlay;
    follow: boolean;
    focusPoint?: {
        x: number;
        y: number;
        key: number;
    } | null;
    onCameraChange?: (zoom: number) => void;
}
interface Camera {
    x: number;
    y: number;
    zoom: number;
}
const TILE = 12;
const terrainColors = { water: '#163e43', sand: '#a99f75', grass: '#537254', forest: '#3f614b', hill: '#737d65' };
const actionColors: Record<string, string> = { 'gather-food': '#dbbd78', 'gather-wood': '#c69567', eat: '#dbc78a', rest: '#acc0d8', trade: '#e6c16b', socialize: '#d2a4b8', build: '#b7c6b1', wander: '#9bb5a2', idle: '#a6b1a5' };
const noise = (x: number, y: number, seed = 0) => { const n = Math.sin(x * 127.1 + y * 311.7 + seed * 17.3) * 43758.5453; return n - Math.floor(n); };
function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function makeTerrain(world: World): HTMLCanvasElement {
    const layer = document.createElement('canvas');
    layer.width = world.width * TILE;
    layer.height = world.height * TILE;
    const ctx = layer.getContext('2d')!;
    for (let y = 0; y < world.height; y++)
        for (let x = 0; x < world.width; x++) {
            const tile = world.tiles[y * world.width + x], px = x * TILE, py = y * TILE, n = noise(x, y);
            ctx.fillStyle = terrainColors[tile.terrain];
            ctx.fillRect(px, py, TILE, TILE);
            ctx.fillStyle = n > .5 ? `rgba(224,230,173,${(n - .5) * .13})` : `rgba(0,24,24,${(.5 - n) * .15})`;
            ctx.fillRect(px, py, TILE, TILE);
            if (tile.terrain === 'water') {
                if (n > .82) {
                    ctx.fillStyle = '#3b5d5d';
                    ctx.fillRect(px + 2, py + 5, 5, .6);
                }
                continue;
            }
            // A subtle shoreline follows the actual terrain, never decorative land.
            for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
                const nx = x + dx, ny = y + dy;
                if (nx >= 0 && ny >= 0 && nx < world.width && ny < world.height && world.tiles[ny * world.width + nx].terrain === 'water') {
                    ctx.fillStyle = '#acac7a';
                    ctx.fillRect(px + (dx === 1 ? 10 : 0), py + (dy === 1 ? 10 : 0), dx ? 2 : TILE, dy ? 2 : TILE);
                }
            }
            if (tile.terrain === 'grass' && n > .68) {
                ctx.fillStyle = '#74875c';
                ctx.fillRect(px + 4, py + 7, 1, 2);
                ctx.fillRect(px + 7, py + 6, 1, 2);
            }
            if (tile.terrain === 'sand' && n > .6) {
                ctx.fillStyle = '#bfb285';
                ctx.fillRect(px + 6, py + 3, 2, 1);
            }
            if (tile.terrain === 'hill') {
                ctx.fillStyle = '#667261';
                ctx.beginPath();
                ctx.moveTo(px + 1, py + 10);
                ctx.lineTo(px + 5, py + 3);
                ctx.lineTo(px + 11, py + 10);
                ctx.fill();
                ctx.fillStyle = '#919580';
                ctx.beginPath();
                ctx.moveTo(px + 5, py + 3);
                ctx.lineTo(px + 6, py + 7);
                ctx.lineTo(px + 3, py + 7);
                ctx.fill();
            }
            if (tile.terrain === 'forest') {
                const tx = px + 5 + n * 2, ty = py + 5;
                ctx.fillStyle = 'rgba(14,39,32,.28)';
                ctx.beginPath();
                ctx.ellipse(tx + 3, ty + 5, 5, 2.5, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#6b6445';
                ctx.fillRect(tx - 1, ty + 1, 2, 6);
                ctx.fillStyle = n > .4 ? '#2d503b' : '#355941';
                ctx.beginPath();
                ctx.moveTo(tx, ty - 5);
                ctx.lineTo(tx - 5, ty + 4);
                ctx.lineTo(tx + 5, ty + 4);
                ctx.fill();
                ctx.fillStyle = '#54774f';
                ctx.beginPath();
                ctx.moveTo(tx, ty - 5);
                ctx.lineTo(tx - 5, ty + 4);
                ctx.lineTo(tx - 1, ty + 2);
                ctx.fill();
            }
        }
    return layer;
}
function drawBuilding(ctx: CanvasRenderingContext2D, b: Building) {
    const x = (b.x + .5) * TILE, y = (b.y + .5) * TILE;
    const w = b.kind === 'market' ? 30 : b.kind === 'granary' ? 25 : 21;
    const h = b.kind === 'market' ? 20 : 22;
    ctx.fillStyle = 'rgba(12,30,25,.28)';
    ctx.beginPath();
    ctx.ellipse(x + 5, y + 9, w * .65, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    if (b.progress < 1) {
        ctx.strokeStyle = '#bdad81';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 2]);
        ctx.strokeRect(x - w / 2, y - h / 2, w, h);
        ctx.setLineDash([]);
        ctx.fillStyle = '#8b7450';
        ctx.fillRect(x - w / 2, y + 4, w, 4);
        for (let k = 0; k < 3; k++)
            ctx.fillRect(x - w / 2 + k * 8, y - h / 2, 2, h);
        ctx.fillStyle = '#273e32';
        ctx.fillRect(x - w / 2, y + 14, w, 3);
        ctx.fillStyle = '#c6b484';
        ctx.fillRect(x - w / 2, y + 14, w * Math.max(0, b.progress), 3);
        return;
    }
    ctx.fillStyle = '#b7aa83';
    ctx.fillRect(x - w / 2, y - h / 2 + 6, w, h - 5);
    ctx.fillStyle = '#8e876b';
    ctx.fillRect(x + 2, y - h / 2 + 6, w / 2 - 2, h - 5);
    ctx.fillStyle = '#3c473b';
    ctx.fillRect(x - 3, y + 2, 6, 9);
    ctx.fillStyle = '#e5cb84';
    ctx.fillRect(x - w / 2 + 3, y, 4, 4);
    ctx.fillRect(x + w / 2 - 7, y, 4, 4);
    const roof = b.kind === 'market' ? '#a9986c' : b.kind === 'workshop' ? '#697b76' : b.kind === 'granary' ? '#b39c65' : '#9c7560';
    ctx.fillStyle = roof;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 3, y - h / 2 + 7);
    ctx.lineTo(x, y - h / 2 - 5);
    ctx.lineTo(x + w / 2 + 3, y - h / 2 + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,226,162,.17)';
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 3, y - h / 2 + 7);
    ctx.lineTo(x, y - h / 2 - 5);
    ctx.lineTo(x - 2, y - h / 2 + 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(56,49,36,.35)';
    ctx.lineWidth = .6;
    ctx.beginPath();
    ctx.moveTo(x - w / 2 - 2, y - h / 2 + 8);
    ctx.lineTo(x + w / 2 + 2, y - h / 2 + 8);
    ctx.stroke();
    if (b.kind === 'market') {
        ctx.fillStyle = '#d4c39a';
        ctx.fillRect(x - w / 2 - 2, y + 4, w + 4, 3);
        for (let i = 0; i < 5; i++) {
            ctx.fillStyle = i % 2 ? '#9b6c55' : '#c2ad79';
            ctx.fillRect(x - w / 2 - 2 + i * 7, y - 1, 7, 5);
        }
        ctx.fillStyle = '#727f47';
        ctx.fillRect(x - 11, y + 8, 5, 4);
        ctx.fillStyle = '#c9a65d';
        ctx.fillRect(x + 6, y + 8, 5, 4);
    }
    if (b.kind === 'workshop') {
        ctx.fillStyle = '#737363';
        ctx.fillRect(x + 5, y - h / 2 - 8, 4, 10);
        ctx.fillStyle = '#b7b19a';
        ctx.fillRect(x + 4, y - h / 2 - 9, 6, 2);
    }
}
function drawAgent(ctx: CanvasRenderingContext2D, agent: Agent, x: number, y: number, selected: boolean, now: number, zoom: number, moving: boolean, reducedMotion: boolean) {
    const bob = moving && !reducedMotion ? Math.sin(now / 90 + agent.id) * .65 : 0;
    if (selected) {
        ctx.strokeStyle = '#e9d394';
        ctx.lineWidth = 1.2 / zoom;
        ctx.beginPath();
        ctx.ellipse(x, y + 4, 7, 4, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(239,218,158,.12)';
        ctx.fill();
    }
    ctx.fillStyle = 'rgba(9,27,22,.3)';
    ctx.beginPath();
    ctx.ellipse(x + 1, y + 4, 4, 2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#263d35';
    ctx.fillRect(x - 2, y + 1 + bob, 1.5, 3);
    ctx.fillRect(x + .6, y + 1 - bob, 1.5, 3);
    ctx.fillStyle = agent.color || '#c2b594';
    rounded(ctx, x - 2.8, y - 4 + bob, 5.6, 6, 1.4);
    ctx.fill();
    ctx.fillStyle = '#d4b58e';
    ctx.beginPath();
    ctx.arc(x, y - 5 + bob, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#514738';
    ctx.beginPath();
    ctx.arc(x, y - 5.7 + bob, 2.1, Math.PI, Math.PI * 2);
    ctx.fill();
    if (agent.inventory.wood > 0) {
        ctx.fillStyle = '#9d7950';
        ctx.save();
        ctx.translate(x + 3, y - 1);
        ctx.rotate(-.25);
        ctx.fillRect(0, -2, 2, 6);
        ctx.restore();
    }
    else if (agent.inventory.food > 0) {
        ctx.fillStyle = '#b8a66d';
        ctx.fillRect(x + 2.5, y - 1, 2.5, 3);
    }
    if (!moving && agent.action.kind === 'rest') {
        ctx.fillStyle = '#b8d1da';
        ctx.font = '6px sans-serif';
        ctx.fillText('z', x + 4, y - 5);
    }
    if (!moving && ['gather-food', 'gather-wood', 'build'].includes(agent.action.kind)) {
        const f = reducedMotion ? 0 : Math.sin(now / 180 + agent.id);
        ctx.strokeStyle = actionColors[agent.action.kind];
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 3, y - 2);
        ctx.lineTo(x + 6, y - 4 - f * 2);
        ctx.stroke();
    }
    if (selected || zoom > 2) {
        ctx.fillStyle = actionColors[agent.action.kind];
        ctx.beginPath();
        ctx.arc(x, y - 11, 1.4, 0, Math.PI * 2);
        ctx.fill();
    }
}
export default function WorldCanvas(props: Props) {
    const rootRef = useRef<HTMLDivElement>(null), canvasRef = useRef<HTMLCanvasElement>(null);
    const latest = useRef(props);
    latest.current = props;
    const camera = useRef<Camera>({ x: 0, y: 0, zoom: 1 });
    const size = useRef({ width: 0, height: 0 });
    const hover = useRef<{
        x: number;
        y: number;
    } | null>(null);
    const drag = useRef<{
        x: number;
        y: number;
        startX: number;
        startY: number;
        moved: boolean;
    } | null>(null);
    const resetRef = useRef<() => void>(() => { }), zoomRef = useRef<(factor: number) => void>(() => { });
    const [zoomLabel, setZoomLabel] = useState(100);
    const [hovered, setHovered] = useState<string | null>(null);
    const [dragging, setDragging] = useState(false);
    useEffect(() => {
        const canvas = canvasRef.current!, container = rootRef.current!, ctx = canvas.getContext('2d')!;
        let frame = 0, terrain: HTMLCanvasElement | null = null, terrainSignature = '', lastSeed = '', lastTick = -1;
        let previous = new Map<number, {
            x: number;
            y: number;
        }>(), targets = new Map<number, {
            x: number;
            y: number;
        }>(), snapshotAt = 0;
        let lastSnapshot: World | null = null;
        let lastFocus = -1, initialized = false, lastZoomReport = 0;
        const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
        const fit = () => { const w = latest.current.world; camera.current = { x: w.width * TILE / 2, y: w.height * TILE / 2, zoom: Math.min(size.current.width / (w.width * TILE), size.current.height / (w.height * TILE)) * .94 }; setZoomLabel(Math.round(camera.current.zoom * 100)); latest.current.onCameraChange?.(camera.current.zoom); };
        resetRef.current = fit;
        const bounds = () => { const w = latest.current.world, c = camera.current; c.zoom = Math.min(5, Math.max(.2, c.zoom)); c.x = Math.max(0, Math.min(w.width * TILE, c.x)); c.y = Math.max(0, Math.min(w.height * TILE, c.y)); };
        const zoomAt = (factor: number, sx = size.current.width / 2, sy = size.current.height / 2) => { const c = camera.current; const wx = c.x + (sx - size.current.width / 2) / c.zoom, wy = c.y + (sy - size.current.height / 2) / c.zoom; c.zoom = Math.min(5, Math.max(.2, c.zoom * factor)); c.x = wx - (sx - size.current.width / 2) / c.zoom; c.y = wy - (sy - size.current.height / 2) / c.zoom; bounds(); setZoomLabel(Math.round(c.zoom * 100)); latest.current.onCameraChange?.(c.zoom); };
        zoomRef.current = (factor) => zoomAt(factor);
        const resize = () => { const rect = container.getBoundingClientRect(); size.current = { width: rect.width, height: rect.height }; const dpr = Math.min(window.devicePixelRatio || 1, 2); canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr); if (!initialized && rect.width && rect.height) {
            fit();
            initialized = true;
        } };
        const ro = new ResizeObserver(resize);
        ro.observe(container);
        window.addEventListener('resize', resize);
        resize();
        const coords = (e: {
            clientX: number;
            clientY: number;
        }) => { const r = canvas.getBoundingClientRect(), c = camera.current; return { x: (c.x + (e.clientX - r.left - size.current.width / 2) / c.zoom) / TILE, y: (c.y + (e.clientY - r.top - size.current.height / 2) / c.zoom) / TILE }; };
        const down = (e: PointerEvent) => { if (e.button !== 0)
            return; canvas.focus({ preventScroll: true }); drag.current = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moved: false }; canvas.setPointerCapture(e.pointerId); };
        const move = (e: PointerEvent) => { hover.current = coords(e); const d = drag.current; if (d) {
            if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 4)
                d.moved = true;
            if (d.moved) {
                camera.current.x -= (e.clientX - d.x) / camera.current.zoom;
                camera.current.y -= (e.clientY - d.y) / camera.current.zoom;
                bounds();
                setDragging(true);
            }
            d.x = e.clientX;
            d.y = e.clientY;
        }
        else {
            const p = hover.current;
            const a = latest.current.world.agents.find(a => a.alive && Math.hypot(a.x + .5 - p.x, a.y + .5 - p.y) < Math.max(.8, 5 / (camera.current.zoom * TILE)));
            setHovered(a?.name ?? null);
        } };
        const up = (e: PointerEvent) => { const d = drag.current; drag.current = null; setDragging(false); if (!d || d.moved)
            return; const p = coords(e), state = latest.current; if (state.tool) {
            const x = Math.floor(p.x), y = Math.floor(p.y);
            if (x >= 0 && y >= 0 && x < state.world.width && y < state.world.height && state.world.tiles[y * state.world.width + x].terrain !== 'water')
                state.onIntervene(state.tool, x, y);
            return;
        } let nearest: Agent | undefined, distance = Math.max(1, 9 / (camera.current.zoom * TILE)); for (const a of state.world.agents) {
            if (!a.alive)
                continue;
            const ad = Math.hypot(a.x + .5 - p.x, a.y + .5 - p.y);
            if (ad < distance) {
                nearest = a;
                distance = ad;
            }
        } state.onSelect(nearest?.id ?? null); };
        const cancel = () => { drag.current = null; setDragging(false); };
        const leave = () => { if (!drag.current)
            hover.current = null; setHovered(null); };
        const wheel = (e: WheelEvent) => { e.preventDefault(); const rect = canvas.getBoundingClientRect(); zoomAt(Math.exp(-e.deltaY * .0012), e.clientX - rect.left, e.clientY - rect.top); };
        const key = (e: KeyboardEvent) => { if (e.target !== canvas)
            return; const step = 55 / camera.current.zoom; if (['ArrowUp', 'w', 'W'].includes(e.key)) {
            camera.current.y -= step;
            e.preventDefault();
        } if (['ArrowDown', 's', 'S'].includes(e.key)) {
            camera.current.y += step;
            e.preventDefault();
        } if (['ArrowLeft', 'a', 'A'].includes(e.key)) {
            camera.current.x -= step;
            e.preventDefault();
        } if (['ArrowRight', 'd', 'D'].includes(e.key)) {
            camera.current.x += step;
            e.preventDefault();
        } if (e.key === '+' || e.key === '=') {
            zoomAt(1.25);
            e.preventDefault();
        } if (e.key === '-') {
            zoomAt(.8);
            e.preventDefault();
        } if (e.key === '0') {
            fit();
            e.preventDefault();
        } bounds(); };
        canvas.addEventListener('pointerdown', down);
        canvas.addEventListener('pointermove', move);
        canvas.addEventListener('pointerup', up);
        canvas.addEventListener('pointercancel', cancel);
        canvas.addEventListener('pointerleave', leave);
        canvas.addEventListener('wheel', wheel, { passive: false });
        canvas.addEventListener('keydown', key);
        const render = (now: number) => {
            const { world, selectedId, tool, overlay, follow, focusPoint } = latest.current;
            const w = size.current.width, h = size.current.height, dpr = Math.min(window.devicePixelRatio || 1, 2), c = camera.current;
            if (world.seed !== lastSeed) {
                lastSeed = world.seed;
                terrainSignature = '';
                previous.clear();
                targets.clear();
                lastTick = -1;
                if (initialized)
                    fit();
            }
            if (world !== lastSnapshot || world.tick !== lastTick) {
                lastSnapshot = world;
                const blend = motionQuery.matches ? 1 : Math.min(1, (now - snapshotAt) / 100);
                previous = new Map(world.agents.map(a => { const old = targets.get(a.id), p = previous.get(a.id); return [a.id, old ? { x: p ? p.x + (old.x - p.x) * blend : old.x, y: p ? p.y + (old.y - p.y) * blend : old.y } : { x: a.x, y: a.y }]; }));
                targets = new Map(world.agents.map(a => [a.id, { x: a.x, y: a.y }]));
                snapshotAt = now;
                lastTick = world.tick;
                // Hash terrain types on each incoming snapshot so imports at the same seed/tick
                // also invalidate cached terrain. Resource stocks are drawn separately.
                let terrainHash = 2166136261;
                for (const tile of world.tiles)
                    terrainHash = Math.imul(terrainHash ^ tile.terrain.charCodeAt(0), 16777619);
                const signature = world.seed + ':' + terrainHash + ':' + world.width + ':' + world.height;
                if (signature !== terrainSignature) {
                    terrain = makeTerrain(world);
                    terrainSignature = signature;
                }
            }
            if (focusPoint && focusPoint.key !== lastFocus) {
                lastFocus = focusPoint.key;
                c.x = (focusPoint.x + .5) * TILE;
                c.y = (focusPoint.y + .5) * TILE;
                c.zoom = Math.max(c.zoom, 1.35);
                setZoomLabel(Math.round(c.zoom * 100));
            }
            const selected = world.agents.find(a => a.id === selectedId);
            if (follow && selected && !drag.current) {
                c.x = (selected.x + .5) * TILE;
                c.y = (selected.y + .5) * TILE;
            }
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);
            ctx.fillStyle = '#163e43';
            ctx.fillRect(0, 0, w, h);
            ctx.save();
            ctx.translate(w / 2, h / 2);
            ctx.scale(c.zoom, c.zoom);
            ctx.translate(-c.x, -c.y);
            if (terrain)
                ctx.drawImage(terrain, 0, 0);
            const left = Math.max(0, Math.floor((c.x - w / 2 / c.zoom) / TILE) - 2), right = Math.min(world.width, Math.ceil((c.x + w / 2 / c.zoom) / TILE) + 2), top = Math.max(0, Math.floor((c.y - h / 2 / c.zoom) / TILE) - 2), bottom = Math.min(world.height, Math.ceil((c.y + h / 2 / c.zoom) / TILE) + 2);
            for (let ty = top; ty < bottom; ty++)
                for (let tx = left; tx < right; tx++) {
                    const tile = world.tiles[ty * world.width + tx];
                    if (tile.food > 0 && tile.terrain !== 'water') {
                        ctx.fillStyle = overlay === 'food' ? 'rgba(231,198,107,.65)' : '#b5ac65';
                        if (overlay === 'food') {
                            ctx.globalAlpha = Math.min(.7, .12 + tile.food / 100);
                            ctx.fillRect(tx * TILE, ty * TILE, TILE, TILE);
                            ctx.globalAlpha = 1;
                        }
                        else if (noise(tx, ty, 2) > .45) {
                            ctx.fillRect(tx * TILE + 4, ty * TILE + 8, 2, 2);
                            if (tile.food > 10)
                                ctx.fillRect(tx * TILE + 8, ty * TILE + 5, 2, 2);
                        }
                    }
                }
            // Paths connect existing buildings, visually describing the settlement.
            for (const community of world.communities) {
                const buildings = world.buildings.filter(b => Math.hypot(b.x - community.x, b.y - community.y) < 16);
                ctx.strokeStyle = 'rgba(189,174,122,.36)';
                ctx.lineWidth = 5;
                ctx.lineCap = 'round';
                for (const b of buildings) {
                    ctx.beginPath();
                    ctx.moveTo((b.x + .5) * TILE, (b.y + .5) * TILE);
                    ctx.lineTo((community.x + .5) * TILE, (b.y + .5) * TILE);
                    ctx.lineTo((community.x + .5) * TILE, (community.y + .5) * TILE);
                    ctx.stroke();
                }
            }
            if (overlay === 'communities')
                for (const community of world.communities) {
                    ctx.strokeStyle = community.color;
                    ctx.fillStyle = community.color + '18';
                    ctx.lineWidth = 1.5 / c.zoom;
                    ctx.setLineDash([5 / c.zoom, 5 / c.zoom]);
                    ctx.beginPath();
                    ctx.arc((community.x + .5) * TILE, (community.y + .5) * TILE, 15 * TILE, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.setLineDash([]);
                }
            if (selected?.action.path.length) {
                ctx.strokeStyle = 'rgba(238,218,165,.45)';
                ctx.lineWidth = 1 / c.zoom;
                ctx.setLineDash([3 / c.zoom, 4 / c.zoom]);
                ctx.beginPath();
                ctx.moveTo((selected.x + .5) * TILE, (selected.y + .5) * TILE);
                for (const cell of selected.action.path) {
                    ctx.lineTo((cell % world.width + .5) * TILE, (Math.floor(cell / world.width) + .5) * TILE);
                }
                ctx.stroke();
                ctx.setLineDash([]);
            }
            const blend = motionQuery.matches ? 1 : Math.min(1, (now - snapshotAt) / 100);
            const entities: ({
                type: 'building';
                y: number;
                b: Building;
            } | {
                type: 'agent';
                y: number;
                a: Agent;
                x: number;
                moving: boolean;
            })[] = world.buildings.map(b => ({ type: 'building', y: b.y, b }));
            for (const a of world.agents) {
                if (!a.alive)
                    continue;
                const p = previous.get(a.id) ?? a, t = targets.get(a.id) ?? a, x = p.x + (t.x - p.x) * blend, y = p.y + (t.y - p.y) * blend;
                entities.push({ type: 'agent', y, a, x, moving: Math.abs(t.x - p.x) + Math.abs(t.y - p.y) > .01 && blend < 1 });
            }
            entities.sort((a, b) => a.y - b.y);
            for (const e of entities) {
                if (e.type === 'building')
                    drawBuilding(ctx, e.b);
                else
                    drawAgent(ctx, e.a, (e.x + .5) * TILE, (e.y + .5) * TILE, e.a.id === selectedId, now, c.zoom, e.moving, motionQuery.matches);
            }
            for (const community of world.communities) {
                ctx.save();
                ctx.translate((community.x + .5) * TILE, (community.y - 6) * TILE);
                ctx.scale(1 / c.zoom, 1 / c.zoom);
                ctx.font = '600 10px system-ui, sans-serif';
                ctx.textAlign = 'center';
                const textWidth = ctx.measureText(community.name.toUpperCase()).width;
                ctx.fillStyle = 'rgba(15,35,29,.78)';
                rounded(ctx, -textWidth / 2 - 12, -13, textWidth + 24, 23, 4);
                ctx.fill();
                ctx.fillStyle = '#e5dec5';
                ctx.fillText(community.name.toUpperCase(), 0, 2);
                ctx.restore();
            }
            if (tool && hover.current) {
                const p = hover.current, x = Math.floor(p.x), y = Math.floor(p.y), valid = x >= 0 && y >= 0 && x < world.width && y < world.height && world.tiles[y * world.width + x].terrain !== 'water';
                const color = valid ? '#ecd5a0' : '#dc8c7e';
                ctx.strokeStyle = color;
                ctx.fillStyle = valid ? 'rgba(234,205,144,.12)' : 'rgba(220,130,110,.12)';
                ctx.lineWidth = 1.5 / c.zoom;
                ctx.setLineDash([4 / c.zoom, 3 / c.zoom]);
                const radius = tool === 'spawn' ? 0 : tool === 'drought' ? 8 : 4;
                ctx.beginPath();
                ctx.rect((x - radius) * TILE, (y - radius) * TILE, (radius * 2 + 1) * TILE, (radius * 2 + 1) * TILE);
                ctx.fill();
                ctx.stroke();
                ctx.setLineDash([]);
                ctx.beginPath();
                ctx.moveTo((x + .5) * TILE - 4, (y + .5) * TILE);
                ctx.lineTo((x + .5) * TILE + 4, (y + .5) * TILE);
                ctx.moveTo((x + .5) * TILE, (y + .5) * TILE - 4);
                ctx.lineTo((x + .5) * TILE, (y + .5) * TILE + 4);
                ctx.stroke();
            }
            ctx.restore();
            // Gentle vignette integrates the world with the surrounding game chrome.
            const vignette = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .25, w / 2, h / 2, Math.max(w, h) * .65);
            vignette.addColorStop(0, 'rgba(9,21,21,0)');
            vignette.addColorStop(1, 'rgba(9,21,21,.4)');
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, w, h);
            if (now - lastZoomReport > 1500) {
                lastZoomReport = now;
                latest.current.onCameraChange?.(c.zoom);
            }
            frame = requestAnimationFrame(render);
        };
        frame = requestAnimationFrame(render);
        return () => { cancelAnimationFrame(frame); ro.disconnect(); window.removeEventListener('resize', resize); canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', cancel); canvas.removeEventListener('pointerleave', leave); canvas.removeEventListener('wheel', wheel); canvas.removeEventListener('keydown', key); };
    }, []);
    return <div ref={rootRef} className="genesis-world-canvas" style={{ position: 'relative', width: '100%', height: '100%', minHeight: 320, overflow: 'hidden', background: '#142b2e' }}>
    <canvas ref={canvasRef} tabIndex={0} aria-label="Living civilization map. Drag to pan, scroll to zoom, click an inhabitant to inspect. Use arrow keys or W A S D to pan, plus and minus to zoom, zero to fit the world." style={{ display: 'block', width: '100%', height: '100%', outlineOffset: -3, touchAction: 'none', cursor: props.tool ? 'crosshair' : dragging ? 'grabbing' : 'grab' }}/>
    <div style={{ position: 'absolute', right: 20, bottom: 18, display: 'flex', gap: 1, padding: 3, border: '1px solid #65786c45', borderRadius: 8, background: '#142723e8', boxShadow: '0 4px 16px #0002' }} aria-label="Map controls">
      <MapButton label="Zoom out" onClick={() => zoomRef.current(.8)}>−</MapButton>
      <button onClick={() => resetRef.current()} aria-label="Fit entire world" title="Fit entire world (0)" style={{ color: '#aebbae', background: 'none', border: 0, padding: '0 8px', font: '10px ui-monospace, monospace', cursor: 'pointer', minWidth: 48 }}>{zoomLabel}%</button>
      <MapButton label="Zoom in" onClick={() => zoomRef.current(1.25)}>+</MapButton>
    </div>
    <div style={{ position: 'absolute', right: 20, top: 110, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, color: '#b6c1af99', pointerEvents: 'none' }} aria-hidden="true"><span style={{ font: '9px system-ui', letterSpacing: 2 }}>N</span><svg width="18" height="28" viewBox="0 0 18 28"><path d="M9 0L16 23L9 18L2 23Z" fill="#c1c9b780"/><path d="M9 0V18L2 23Z" fill="#c1c9b733"/></svg></div>
    {(hovered || props.tool) && <div style={{ position: 'absolute', left: '50%', bottom: 20, transform: 'translateX(-50%)', background: '#142723e8', border: '1px solid #c4ba8c44', borderRadius: 6, padding: '8px 13px', color: '#d9d7bc', font: '11px system-ui', pointerEvents: 'none', whiteSpace: 'nowrap' }}>{props.tool ? `Click the world to ${props.tool === 'abundance' ? 'add food' : props.tool === 'drought' ? 'dry this area & pause island regrowth' : props.tool === 'plant' ? 'plant woodland' : 'welcome a settler'} · Esc to cancel` : hovered}</div>}
    <span style={{ position: 'absolute', right: 20, bottom: 24, color: '#aab8a48c', font: '9px system-ui', letterSpacing: 1.2, pointerEvents: 'none' }}></span>
  </div>;
}
function MapButton({ label, onClick, children }: {
    label: string;
    onClick: () => void;
    children: React.ReactNode;
}) { return <button aria-label={label} title={label} onClick={onClick} style={{ width: 28, height: 28, color: '#dfdec9', background: 'none', border: 0, borderRadius: 4, fontSize: 18, cursor: 'pointer' }}>{children}</button>; }
