import { describe, expect, it } from 'vitest';
import { doorstepHeap, doorstepTool } from './doorstepChore';

describe('the keeper at her door', () => {
  it('takes the tool the season calls for', () => {
    expect(doorstepTool('summer', false)).toBe('broom');
    expect(doorstepTool('spring', false)).toBe('can');
    expect(doorstepTool('autumn', false)).toBe('rake');
    expect(doorstepTool('winter', false)).toBe('shovel');
  });

  it('leaves the watering to the rain', () => {
    expect(doorstepTool('spring', true)).toBe('broom');
    expect(doorstepTool('autumn', true)).toBe('rake');
  });

  it('heaps up leaves in autumn and snow in winter, nothing otherwise', () => {
    expect(doorstepHeap('autumn')).toBe('leaves');
    expect(doorstepHeap('winter')).toBe('snow');
    expect(doorstepHeap('spring')).toBeNull();
    expect(doorstepHeap('summer')).toBeNull();
  });
});
