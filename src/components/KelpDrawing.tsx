import type { KelpMood } from "../kelp/mood";

/*
  Kelp as a flat ink drawing. The page shows this while the 3D clifftop
  loads, and keeps it when the browser can't draw WebGL. It tips its head
  while someone types, bobs while it looks through the notes, and comes back
  with a note in its bill, the way puffins carry fish crosswise.
*/

export function KelpDrawing({ mood, beat }: { mood: KelpMood; beat: number }) {
  return (
    // A new beat restarts the one-off motions (the note, the head shake).
    <svg
      key={`${mood}-${beat}`}
      className="kelp-drawing"
      data-mood={mood}
      viewBox="0 0 64 72"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className="kelp-dark"
        d="M36 14c7 1 11 7 11 15 2 7 4 15 3 22-1 5-2 8-2 11l4 3-8-.5c-5 0-9-.5-12-2-3-5-4-11-3-18 0-8 1-17 3-24z"
      />
      <path
        className="kelp-light"
        d="M23 29c-5 4-8 11-7.5 19 .5 7 4 12 10 14.5 4 1.5 9 .5 10.5-2.5-3.5-2-5.5-6.5-5.5-12.5 0-6 1-12 1.5-17.5-3 .5-6 0-9-1.5z"
      />
      <path
        className="kelp-hatch"
        d="M18.5 45c.8 6 3.6 10.5 8 13.5M20.8 41c.2 7 2.4 12 6.6 15.4M23.4 38c0 6.5 1.4 11.6 4.6 15M17.6 50c1 3 2.4 5.6 4.6 7.6"
      />
      <path
        className="kelp-sheen"
        d="M40 24c3 4 4.5 10 5 16M42.5 27c2 4 3.2 9 3.6 14M39 34c2 6 2.6 13 2.2 21M44.5 46c.8 4 .8 8 .2 11M38.5 31c3 1 5.2 4 6 9 1 6 .8 12-.5 17"
      />
      <path
        className="kelp-feet"
        d="M27.6 62.6l-.5 3.6-4.8 1.3h9.2l-1.6-1.2.1-3.5zM35.2 62.4l.3 3.6-3.2 1.5h8.8l-2.7-1.6-.5-3.5z"
      />

      <g className="kelp-head">
        <path
          className="kelp-dark"
          d="M23 18c0-7 5-11.5 11-11.5 5.5 0 9 4 9 9.5 0 5-1.5 10-3.5 14.5-4.5 2-10.5 2.2-15.5 0-1-4-1-8.5-1-12.5z"
        />
        <path
          className="kelp-face"
          d="M22.6 12c3.2-2.4 7.6-2.6 10.8-.4 3 2 4.2 6.2 3.2 9.6-1.2 4-4.6 6.4-9 6.4-2.6 0-4.4-.8-5.4-2.4z"
        />
        <path
          className="kelp-hatch"
          d="M29.5 23.6c1.8 0 3.6-1 4.8-2.8M28.4 25.6c2.4 0 4.6-1.2 6-3.2M33.6 14c1 1 1.6 2.4 1.8 3.8"
        />
        <g className="kelp-eye">
          <circle cx="27.4" cy="16.6" r="1.05" />
          <path d="M26.8 14.4l.6-1.4.6 1.4M29.4 17.6l2 1.2" />
        </g>
        {/* The note Kelp brings back, held crosswise like a fish. */}
        <g className="kelp-note">
          <path
            className="kelp-note-paper"
            d="M12.8 20.4l5.6 1.4-1.8 9.8-5.8-1.2z"
          />
          <path className="kelp-note-edge" d="M12.8 20.4l-2 10" />
          <path
            className="kelp-note-lines"
            d="M12.9 25.4l3.6.8M12.5 27.6l3.6.8M12.1 29.7l2.4.5"
          />
        </g>
        <path
          className="kelp-bill-base"
          d="M22.8 11.4c-1.1 3-1.4 9.6-.3 14.8l2.1-.4c-.8-4.6-.7-9.8.3-13.6z"
        />
        <path
          className="kelp-bill-ridge"
          d="M22.8 11.4l-1.4.5c-1 3.4-1.2 9.4-.2 14.8l1.3-.5c-1.1-5.2-.8-11.6.3-14.8z"
        />
        <path
          className="kelp-bill"
          d="M21.4 11.9c-4.2 1.3-8.4 4.6-10.6 9.3 2.5.9 6.7 3.5 10.4 5.5-1-5.4-.8-11.4.2-14.8z"
        />
        <path
          className="kelp-bill-lines"
          d="M17.6 14.4c-1.1 2.7-1.1 6.2.2 9.6M14.6 17c-.6 1.9-.5 3.8.3 5.6M10.8 21.2c3.2.5 6.8 1.3 10.5 2.2M20 26.2c.6.6 1.4.8 2.2.6"
        />
      </g>
    </svg>
  );
}
