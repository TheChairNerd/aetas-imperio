// The look at the machine: which level of pictures fits. The numbers of the test picture were measured on real chips; the rest is what the rules promise.
import { describe, it, expect, beforeEach, vi } from 'vitest'; import { pickLevel, called, pretended, LEVELS, lighter, remembered } from '../src/device.js';
const FHD = { wide: 1920, high: 1080, ratio: 1 }, BIG = 0.017, SMALL = 1.33 /* a large card, and the small chip inside a processor */;
describe('the level of the pictures', () => {
  it('is the richest on a large card, also on a large screen', () => { expect(pickLevel({ cost: BIG, ...FHD })).toBe('high'); expect(pickLevel({ cost: BIG, wide: 3840, high: 2160, ratio: 1.5 })).toBe('high'); });
  it('is the lightest for a small chip at a full screen, and a little more on a small screen', () => { expect(pickLevel({ cost: SMALL, ...FHD })).toBe('min'); expect(pickLevel({ cost: SMALL, wide: 1366, high: 768, ratio: 1 })).toBe('low'); });
  it('is the lightest without a graphics chip, without an answer, and with very little memory', () => { expect(pickLevel({ cost: 0.1, name: 'Google SwiftShader', ...FHD })).toBe('min'); expect(pickLevel({ cost: 0.1, name: 'Microsoft Basic Render Driver', ...FHD })).toBe('min'); expect(pickLevel({ cost: 0, ...FHD })).toBe('min'); expect(pickLevel({ cost: BIG, memory: 2, ...FHD })).toBe('min'); });
  it('keeps phones at the light one at most, tablets at the fine one', () => { const phone = { wide: 390, high: 844, ratio: 3, phone: true, touch: true }, pad = { wide: 1180, high: 820, ratio: 2, touch: true }; expect(pickLevel({ cost: 0.5, ...phone })).toBe('low'); expect(pickLevel({ cost: 8, ...phone })).toBe('min'); expect(pickLevel({ cost: 0.4, ...pad })).toBe('mid'); expect(pickLevel({ cost: 1.2, ...pad })).toBe('low'); expect(pickLevel({ cost: 3.5, ...pad })).toBe('min'); });
  it('listens to a slow processor', () => { expect(pickLevel({ cost: BIG, brain: 20, ...FHD })).toBe('low'); expect(pickLevel({ cost: BIG, brain: 60, ...FHD })).toBe('min'); });
  it('never gives more to a weaker machine', () => { let last = 9; for (let c = 0.01; c < 40; c *= 1.15) { const i = LEVELS.indexOf(pickLevel({ cost: c, ...FHD })); expect(i).toBeLessThanOrEqual(last); last = i; } expect(last).toBe(0); });
});
describe('the name of the chip', () => {
  it('is shown as people know it', () => { for (const [a, b] of [['ANGLE (AMD, AMD Radeon(TM) Graphics (0x000013C0) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'AMD Radeon Graphics'], ['ANGLE (NVIDIA, NVIDIA GeForce RTX 5090 (0x00002B85) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'NVIDIA GeForce RTX 5090'], ['ANGLE (Intel, Intel(R) UHD Graphics 620 (0x00005917) Direct3D11 vs_5_0 ps_5_0, D3D11)', 'Intel UHD Graphics 620'], ['ANGLE (Apple, ANGLE Metal Renderer: Apple M1, Unspecified Version)', 'Apple M1'], ['Adreno (TM) 610', 'Adreno 610'], ['Mali-G52 MC2', 'Mali-G52 MC2'], ['Apple GPU', 'Apple GPU'], ['', '']]) expect(called(a)).toBe(b); });
  it('gives away a chip that is only pretended', () => { expect(pretended('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)')).toBe(true); expect(pretended('llvmpipe (LLVM 15.0.7, 256 bits)')).toBe(true); expect(pretended('AMD Radeon Graphics')).toBe(false); });
});
describe('when it was too much after all', () => {
  beforeEach(() => { const m = new Map(); vi.stubGlobal('localStorage', { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, v); } }); });
  it('one level less is remembered, down to the lightest', () => { expect(lighter()).toBe(null); localStorage.setItem('hm-machine', JSON.stringify({ like: 'x', level: 'high' })); expect([lighter(), lighter(), lighter(), lighter()]).toEqual(['mid', 'low', 'min', null]); expect(remembered()).toMatchObject({ like: 'x', level: 'min', cut: true }); });
});
