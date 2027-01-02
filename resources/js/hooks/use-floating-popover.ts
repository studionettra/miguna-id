import * as React from 'react';

export interface FloatingPopoverState {
    portalContainer: HTMLElement | null;
    style: React.CSSProperties;
    placement: 'bottom' | 'top';
}

interface UseFloatingPopoverOptions {
    open: boolean;
    triggerRef: React.RefObject<HTMLElement | null>;
    popoverRef: React.RefObject<HTMLElement | null>;
    onClose: () => void;
    estimatedHeight?: number;
    minWidth?: number;
    fixedWidth?: number;
    align?: 'left' | 'right';
    matchTriggerWidth?: boolean;
    offset?: number;
}

/**
 * Positions a portaled popover anchored to a trigger element with automatic
 * viewport edge clamping, top/bottom collision flipping, and Radix Dialog compatibility.
 */
export function useFloatingPopover({
    open,
    triggerRef,
    popoverRef,
    onClose,
    estimatedHeight = 280,
    minWidth = 180,
    fixedWidth,
    align = 'left',
    matchTriggerWidth = true,
    offset = 6,
}: UseFloatingPopoverOptions): FloatingPopoverState {
    const [state, setState] = React.useState<FloatingPopoverState>({
        portalContainer: null,
        style: { position: 'fixed', visibility: 'hidden' },
        placement: 'bottom',
    });

    const onCloseRef = React.useRef(onClose);

    React.useEffect(() => {
        onCloseRef.current = onClose;
    }, [onClose]);

    const updatePosition = React.useCallback(() => {
        const trigger = triggerRef.current;
        if (!trigger || typeof window === 'undefined') {
            return;
        }

        const triggerRect = trigger.getBoundingClientRect();
        const dialogEl = trigger.closest<HTMLElement>('[role="dialog"]');
        const portalContainer = dialogEl ?? document.body;

        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;
        const viewportMargin = 12;

        const desiredWidth =
            fixedWidth !== undefined
                ? fixedWidth
                : matchTriggerWidth
                  ? Math.max(triggerRect.width, minWidth)
                  : Math.max(triggerRect.width, minWidth);
        const clampedWidth = Math.min(
            desiredWidth,
            Math.max(160, viewportWidth - viewportMargin * 2),
        );

        const spaceBelow = viewportHeight - triggerRect.bottom - viewportMargin;
        const spaceAbove = triggerRect.top - viewportMargin;
        const placement: 'bottom' | 'top' =
            spaceBelow < estimatedHeight && spaceAbove > spaceBelow
                ? 'top'
                : 'bottom';

        if (dialogEl) {
            const dialogRect = dialogEl.getBoundingClientRect();
            const width = Math.min(
                fixedWidth ?? triggerRect.width,
                Math.max(160, dialogRect.width - 16),
            );
            const rawLeft =
                align === 'right'
                    ? triggerRect.right - dialogRect.left - width
                    : triggerRect.left - dialogRect.left;
            const maxLeft = Math.max(8, dialogRect.width - width - 8);
            const left = Math.min(Math.max(8, rawLeft), maxLeft);

            const style: React.CSSProperties =
                placement === 'top'
                    ? {
                          position: 'absolute',
                          left,
                          bottom: dialogRect.bottom - triggerRect.top + offset,
                          width,
                          zIndex: 80,
                      }
                    : {
                          position: 'absolute',
                          left,
                          top: triggerRect.bottom - dialogRect.top + offset,
                          width,
                          zIndex: 80,
                      };

            setState({ portalContainer, style, placement });

            return;
        }

        const preferredLeft =
            align === 'right'
                ? triggerRect.right - clampedWidth
                : triggerRect.left;
        const maxLeft = Math.max(
            viewportMargin,
            viewportWidth - clampedWidth - viewportMargin,
        );
        const left = Math.min(Math.max(viewportMargin, preferredLeft), maxLeft);

        const style: React.CSSProperties =
            placement === 'top'
                ? {
                      position: 'fixed',
                      left,
                      bottom: viewportHeight - triggerRect.top + offset,
                      width: clampedWidth,
                      zIndex: 100,
                  }
                : {
                      position: 'fixed',
                      left,
                      top: triggerRect.bottom + offset,
                      width: clampedWidth,
                      zIndex: 100,
                  };

        setState({ portalContainer, style, placement });
    }, [
        align,
        estimatedHeight,
        fixedWidth,
        matchTriggerWidth,
        minWidth,
        offset,
        triggerRef,
    ]);

    React.useLayoutEffect(() => {
        if (!open) {
            return;
        }

        updatePosition();

        const handleReposition = () => {
            updatePosition();
        };

        window.addEventListener('resize', handleReposition);
        window.addEventListener('scroll', handleReposition, true);

        return () => {
            window.removeEventListener('resize', handleReposition);
            window.removeEventListener('scroll', handleReposition, true);
        };
    }, [open, updatePosition]);

    React.useEffect(() => {
        if (!open) {
            return;
        }

        const handlePointerDown = (event: MouseEvent) => {
            const target = event.target as Node | null;
            if (!target) {
                return;
            }

            if (
                triggerRef.current?.contains(target) ||
                popoverRef.current?.contains(target)
            ) {
                return;
            }

            onCloseRef.current();
        };

        document.addEventListener('mousedown', handlePointerDown);

        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
        };
    }, [open, popoverRef, triggerRef]);

    return state;
}
