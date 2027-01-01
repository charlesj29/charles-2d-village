import { beforeEach, describe, expect, it } from 'vitest';
import { useIslandUiStore } from './state';

describe('island UI store', () => {
  beforeEach(() => {
    useIslandUiStore.setState({
      isDebugOverlayVisible: false,
      hasStartedWalking: false,
      isMusicMuted: false,
      dialog: null,
      dayNightMode: 'auto',
      reduceMotion: false,
      textSize: 'normal',
      photoRequest: 0,
      postcardShot: null,
    });
  });

  it('toggles the debug overlay', () => {
    useIslandUiStore.getState().toggleDebugOverlay();
    expect(useIslandUiStore.getState().isDebugOverlayVisible).toBe(true);
    useIslandUiStore.getState().toggleDebugOverlay();
    expect(useIslandUiStore.getState().isDebugOverlayVisible).toBe(false);
  });

  it('mutes and unmutes the music', () => {
    useIslandUiStore.getState().toggleMusicMuted();
    expect(useIslandUiStore.getState().isMusicMuted).toBe(true);
    useIslandUiStore.getState().toggleMusicMuted();
    expect(useIslandUiStore.getState().isMusicMuted).toBe(false);
    useIslandUiStore.getState().setMusicMuted(true);
    expect(useIslandUiStore.getState().isMusicMuted).toBe(true);
  });

  it('shows and clears the dialog message', () => {
    const view = { id: 1, message: "It's empty.", page: 0, pages: 1 } as const;
    useIslandUiStore.getState().setDialog({ ...view, look: 'plain', tag: null, picture: null });
    expect(useIslandUiStore.getState().dialog?.message).toBe("It's empty.");
    useIslandUiStore.getState().setDialog(null);
    expect(useIslandUiStore.getState().dialog).toBeNull();
  });

  it('cycles the day/night mode: auto, day, night, auto', () => {
    const modes = [0, 1, 2].map(() => {
      useIslandUiStore.getState().cycleDayNightMode();
      return useIslandUiStore.getState().dayNightMode;
    });
    expect(modes).toEqual(['day', 'night', 'auto']);
  });

  it('remembers that the player has started walking', () => {
    expect(useIslandUiStore.getState().hasStartedWalking).toBe(false);
    useIslandUiStore.getState().markStartedWalking();
    useIslandUiStore.getState().markStartedWalking();
    expect(useIslandUiStore.getState().hasStartedWalking).toBe(true);
  });

  it('keeps the accessibility choices: reduce motion and the text size', () => {
    useIslandUiStore.getState().setReduceMotion(true);
    useIslandUiStore.getState().setTextSize('larger');
    expect(useIslandUiStore.getState().reduceMotion).toBe(true);
    expect(useIslandUiStore.getState().textSize).toBe('larger');
  });

  it('asks the canvas for a picture, then holds the postcard until closed', () => {
    useIslandUiStore.getState().requestPhoto();
    useIslandUiStore.getState().requestPhoto();
    expect(useIslandUiStore.getState().photoRequest).toBe(2);
    useIslandUiStore.getState().setPostcardShot('data:image/png;base64,AAAA');
    expect(useIslandUiStore.getState().postcardShot).not.toBeNull();
    useIslandUiStore.getState().setPostcardShot(null);
    expect(useIslandUiStore.getState().postcardShot).toBeNull();
  });
});
