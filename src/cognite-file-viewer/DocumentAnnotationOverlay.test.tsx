import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  DocumentAnnotationOverlay,
  getAllAnnotationColors,
  getAnnotationColor,
} from './DocumentAnnotationOverlay';
import type { DocumentAnnotation } from './types';

const ANNOTATION: DocumentAnnotation = {
  id: 'a1',
  x: 0.1,
  y: 0.2,
  width: 0.3,
  height: 0.4,
  page: 1,
  resourceType: 'asset',
  text: 'P-101',
  annotationType: 'diagrams.AssetLink',
};

describe(DocumentAnnotationOverlay.name, () => {
  it('renders nothing without annotations or a measured page', () => {
    const empty = render(<DocumentAnnotationOverlay annotations={[]} containerWidth={100} containerHeight={100} />);
    expect(empty.container).toBeEmptyDOMElement();

    const unmeasured = render(
      <DocumentAnnotationOverlay annotations={[ANNOTATION]} containerWidth={0} containerHeight={100} />
    );
    expect(unmeasured.container).toBeEmptyDOMElement();
  });

  it('scales the normalised box to the page size', () => {
    const { container } = render(
      <DocumentAnnotationOverlay annotations={[ANNOTATION]} containerWidth={1000} containerHeight={500} />
    );

    const rect = container.querySelector('rect');
    expect(rect).toHaveAttribute('x', '100');
    expect(rect).toHaveAttribute('y', '100');
    expect(rect).toHaveAttribute('width', '300');
    expect(rect).toHaveAttribute('height', '200');
  });

  it.each([
    [90, { x: 400, y: 50, width: 400, height: 150 }],
    [180, { x: 600, y: 200, width: 300, height: 200 }],
    [270, { x: 200, y: 300, width: 400, height: 150 }],
  ] as const)('rotates the box for a %s degree page', (rotation, expected) => {
    // Arrange: a 1000x500 page; the box is x .1 y .2 w .3 h .4
    const { container } = render(
      <DocumentAnnotationOverlay annotations={[ANNOTATION]} containerWidth={1000} containerHeight={500} rotation={rotation} />
    );

    // Assert (values are floats, so compare numerically)
    const rect = container.querySelector('rect');
    expect(Number(rect?.getAttribute('x'))).toBeCloseTo(expected.x);
    expect(Number(rect?.getAttribute('y'))).toBeCloseTo(expected.y);
    expect(Number(rect?.getAttribute('width'))).toBeCloseTo(expected.width);
    expect(Number(rect?.getAttribute('height'))).toBeCloseTo(expected.height);
  });

  it('reports hover and click', () => {
    // Arrange
    const onHover = vi.fn();
    const onClick = vi.fn();
    const { container } = render(
      <DocumentAnnotationOverlay
        annotations={[ANNOTATION]}
        containerWidth={100}
        containerHeight={100}
        onAnnotationHover={onHover}
        onAnnotationClick={onClick}
      />
    );
    const rect = container.querySelector('rect');
    if (!rect) throw new Error('rect not rendered');

    // Act
    fireEvent.mouseEnter(rect);
    fireEvent.mouseLeave(rect);
    fireEvent.click(rect);

    // Assert
    expect(onHover).toHaveBeenNthCalledWith(1, ANNOTATION);
    expect(onHover).toHaveBeenNthCalledWith(2, null);
    expect(onClick).toHaveBeenCalledWith(ANNOTATION);
  });

  it('shows the annotation text as a native tooltip by default', () => {
    const { container } = render(
      <DocumentAnnotationOverlay annotations={[ANNOTATION]} containerWidth={100} containerHeight={100} />
    );

    expect(container.querySelector('title')).toHaveTextContent('P-101');
  });

  it('renders a custom tooltip for the hovered annotation', () => {
    const { container, queryByText } = render(
      <DocumentAnnotationOverlay
        annotations={[ANNOTATION]}
        containerWidth={100}
        containerHeight={100}
        renderAnnotationTooltip={(annotation) => <div>Tooltip for {annotation.text}</div>}
      />
    );
    expect(queryByText(/Tooltip for/)).not.toBeInTheDocument();

    const rect = container.querySelector('rect');
    if (!rect) throw new Error('rect not rendered');
    fireEvent.mouseEnter(rect);

    expect(queryByText('Tooltip for P-101')).toBeInTheDocument();
    expect(container.querySelector('title')).toBeNull();
  });
});

describe('annotation colours', () => {
  it('returns a colour per resource type and a fallback for unknown types', () => {
    expect(getAnnotationColor('asset').stroke).toBe('rgb(212, 106, 226)');
    expect(Object.keys(getAllAnnotationColors())).toContain('timeSeries');
    expect(getAnnotationColor('unknown').stroke).toBe(getAllAnnotationColors().unknown.stroke);
  });
});
