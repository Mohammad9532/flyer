import { useEffect, useRef, useState } from 'react';
import { FilePlus2 } from 'lucide-react';
import { Button } from '../ui/index.js';

const CONFIRM_MS = 4000;

/**
 * "New" with a two-click confirmation, because starting again also clears the
 * undo history: the first click arms the button for a few seconds, the second
 * one calls onConfirm. Any other prop goes to the button (disabled, variant…).
 */
export function NewButton({ onConfirm, variant = 'ghost', ...buttonProps }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const disarm = () => {
    window.clearTimeout(timer.current);
    setArmed(false);
  };

  const handleClick = () => {
    if (armed) {
      disarm();
      onConfirm();
      return;
    }
    setArmed(true);
    timer.current = window.setTimeout(() => setArmed(false), CONFIRM_MS);
  };

  return (
    <Button
      {...buttonProps}
      variant={armed ? 'danger' : variant}
      icon={<FilePlus2 size={16} />}
      title={armed ? undefined : 'Clear the text and photos and start again'}
      onClick={handleClick}
      onBlur={disarm}
    >
      {armed ? 'Click again to clear' : 'New'}
    </Button>
  );
}
