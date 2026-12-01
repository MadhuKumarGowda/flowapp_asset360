import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { computeBaseWidth, useViewport, type ViewportOptions } from './useViewport';

describe(computeBaseWidth.name, () => {
  const container = { width: 800, height: 400 };

  it('uses the explicit width when no fit mode is set or the container is not measured yet', () => {
    expect(computeBaseWidth(undefined, 300, container, null)).toBe(300);
    expect(computeBaseWidth('width', 300, { width: 0, height: 0 }, null)).toBe(300);
  });

  it('fits to the container width', () => {
    expect(computeBaseWidth('width', 300, container, null)).toBe(800);
  });

  it('fits a wide container to the page height when fitting the whole page', () => {
    // A 100x200 page in an 800x400 container is limited by height: width = 400 * (100/200)
    expect(computeBaseWidth('page', undefined, container, { width: 100, height: 200 })).toBe(200);
  });

  it('fits a tall container to its width when fitting the whole page', () => {
    expect(computeBaseWidth('page', undefined, { width: 200, height: 800 }, { width: 400, height: 300 })).toBe(200);
  });

  it('falls back to the explicit width until the page size is known', () => {
    expect(computeBaseWidth('page', 250, container, null)).toBe(250);
    expect(computeBaseWidth('page', 250, container, { width: 100, height: 0 })).toBe(250);
  });
});

describe(useViewport.name, () => {
  beforeEach(() => {
    // happy-dom does not measure layout, so provide a minimal observer.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('zooms toward the cursor on Ctrl + wheel and reports the new zoom and pan', () => {
    // Arrange
    const onZoomChange = vi.fn();
    const onPanChange = vi.fn();
    render(<Harness onZoomChange={onZoomChange} onPanChange={onPanChange} />);

    // Act
    ctrlWheel(screen.getByTestId('viewport'), -100);

    // Assert
    expect(onZoomChange).toHaveBeenCalledWith(expect.closeTo(1.1));
    expect(onPanChange).toHaveBeenCalledTimes(1);
  });

  it('zooms out on Ctrl + wheel down and never below the minimum', () => {
    const onZoomChange = vi.fn();
    render(<Harness zoom={0.25} minZoom={0.25} onZoomChange={onZoomChange} />);

    ctrlWheel(screen.getByTestId('viewport'), 100);

    // Already at the minimum: no change is reported.
    expect(onZoomChange).not.toHaveBeenCalled();
  });

  it('never zooms above the maximum', () => {
    const onZoomChange = vi.fn();
    render(<Harness zoom={4.8} maxZoom={5} onZoomChange={onZoomChange} />);

    ctrlWheel(screen.getByTestId('viewport'), -100);

    expect(onZoomChange).toHaveBeenCalledWith(5);
  });

  it('pans on a plain wheel while zoomed in', () => {
    const onPanChange = vi.fn();
    render(<Harness zoom={2} panOffset={{ x: 10, y: 10 }} onPanChange={onPanChange} />);

    fireEvent.wheel(screen.getByTestId('viewport'), { deltaX: 4, deltaY: 6 });

    expect(onPanChange).toHaveBeenCalledWith({ x: 6, y: 4 });
  });

  it('leaves a plain wheel alone when not zoomed in', () => {
    const onPanChange = vi.fn();
    render(<Harness zoom={1} onPanChange={onPanChange} />);

    fireEvent.wheel(screen.getByTestId('viewport'), { deltaY: 50 });

    expect(onPanChange).not.toHaveBeenCalled();
  });

  it('pans with a middle-click drag while zoomed in', () => {
    // Arrange
    const onPanChange = vi.fn();
    render(<Harness zoom={2} panOffset={{ x: 0, y: 0 }} onPanChange={onPanChange} />);
    const viewport = screen.getByTestId('viewport');

    // Act
    fireEvent.mouseDown(viewport, { button: 1, clientX: 100, clientY: 100 });
    fireEvent.mouseMove(window, { clientX: 130, clientY: 90 });
    fireEvent.mouseUp(window);
    fireEvent.mouseMove(window, { clientX: 500, clientY: 500 });

    // Assert: moved once while dragging, not after release
    expect(onPanChange).toHaveBeenCalledTimes(1);
    expect(onPanChange).toHaveBeenCalledWith({ x: 30, y: -10 });
  });

  it('ignores left-click drags and drags when not zoomed in', () => {
    const onPanChange = vi.fn();
    const { rerender } = render(<Harness zoom={2} onPanChange={onPanChange} />);
    fireEvent.mouseDown(screen.getByTestId('viewport'), { button: 0 });
    fireEvent.mouseMove(window, { clientX: 50, clientY: 50 });

    rerender(<Harness zoom={1} onPanChange={onPanChange} />);
    fireEvent.mouseDown(screen.getByTestId('viewport'), { button: 1 });
    fireEvent.mouseMove(window, { clientX: 80, clientY: 80 });

    expect(onPanChange).not.toHaveBeenCalled();
  });

  it('shows a grab cursor only while zoomed in', () => {
    const { rerender } = render(<Harness zoom={1} />);
    expect(screen.getByTestId('viewport')).toHaveStyle({ cursor: 'default' });

    rerender(<Harness zoom={2} />);
    expect(screen.getByTestId('viewport')).toHaveStyle({ cursor: 'grab' });
  });

  it('keeps its own zoom when uncontrolled', () => {
    render(<Harness />);

    ctrlWheel(screen.getByTestId('viewport'), -100);

    expect(Number(screen.getByTestId('zoom').textContent)).toBeCloseTo(1.1);
  });
});

/** happy-dom drops `ctrlKey` from wheel event init, so set it on the event directly. */
function ctrlWheel(element: HTMLElement, deltaY: number) {
  const event = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
  Object.defineProperty(event, 'ctrlKey', { value: true });
  act(() => {
    element.dispatchEvent(event);
  });
}

function Harness(options: ViewportOptions) {
  const viewport = useViewport(options);
  return (
    <div>
      <div
        data-testid="viewport"
        ref={viewport.viewportRef}
        onMouseDown={viewport.handleMouseDown}
        style={{ cursor: viewport.cursor }}
      />
      <span data-testid="zoom">{viewport.currentZoom}</span>
    </div>
  );
}
