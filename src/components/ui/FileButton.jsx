import { useRef } from 'react';
import { Button } from './Button.jsx';

/**
 * A button that opens the file picker. Keyboard accessible, and the input is
 * cleared after each pick so the same file can be chosen twice in a row.
 *
 * <FileButton accept={IMAGE_ACCEPT} multiple onFiles={(files) => …} icon={<Upload size={16} />}>Add photos</FileButton>
 *
 * onFiles receives File[] (never empty). Other props go to <Button>.
 */
export function FileButton({ accept, multiple = false, onFiles, children, ...buttonProps }) {
  const inputRef = useRef(null);
  return (
    <>
      <Button {...buttonProps} onClick={() => inputRef.current?.click()}>{children}</Button>
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        accept={accept}
        multiple={multiple}
        onChange={(event) => {
          const files = Array.from(event.target.files || []);
          event.target.value = '';
          if (files.length) onFiles?.(files);
        }}
      />
    </>
  );
}
