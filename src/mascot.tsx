export type GhostMood =
  | "idle"
  | "thinking"
  | "working"
  | "success"
  | "concerned"
  | "chat";

type MascotProps = {
  className?: string;
  mood?: GhostMood;
  animated?: boolean;
};

// A layered vector character, not an animated bitmap. Facial expressions and
// accessories can change independently while keeping a consistent silhouette.
export function Mascot({
  className = "",
  mood = "idle",
  animated = false,
}: MascotProps) {
  const expression = className.includes("thinking") ? "thinking" : mood;
  const working = expression === "working";
  const thinking = expression === "thinking";
  const success = expression === "success";
  const concerned = expression === "concerned";
  return (
    <span
      aria-hidden='true'
      className={`mascot ghost-mascot ${animated ? "ghost-animated" : ""} ghost-${expression} ${className}`}
    >
      <svg
        viewBox='0 0 144 150'
        fill='none'
        xmlns='http://www.w3.org/2000/svg'
        focusable='false'
      >
        <g className='ghost-body'>
          <path
            d='M72 18C45 18 30 38 30 66V94C30 109 24 117 18 125C15 130 20 135 27 134L39 131C45 129 48 133 53 138C60 145 66 145 73 139C80 133 85 132 92 138C99 144 104 143 110 136C115 130 119 130 126 133C133 136 138 131 134 125C125 114 117 107 117 91V64C117 36 99 18 72 18Z'
            fill='#ff805f'
            stroke='#2d2335'
            strokeWidth='5.5'
            strokeLinejoin='round'
          />
          <path
            d='M42 53C45 36 58 29 70 27C55 36 49 52 49 73V95C49 109 43 119 33 125L27 127C36 112 39 102 39 88V68C39 62 40 57 42 53Z'
            fill='#fff0dc'
          />
          <path
            d='M30 112C43 109 58 104 73 92C87 104 103 109 119 111C123 118 129 125 132 128C127 132 120 126 114 129C110 132 106 140 100 140C92 140 86 130 79 133C72 135 67 144 60 141C53 139 49 129 42 129C36 129 27 135 21 130C25 123 27 119 30 112Z'
            fill='#2d2335'
          />
          <g
            stroke='#fff0dc'
            strokeWidth='2.8'
            strokeLinecap='round'
            strokeLinejoin='round'
          >
            <path d='M30 112Q54 108 73 92Q93 108 119 111M73 92L73 138M73 92L44 131M73 92L103 134M37 120Q52 115 58 110Q66 118 73 118Q81 118 89 110Q99 118 114 120M48 130Q59 126 62 122Q70 130 73 130Q79 130 85 123Q93 129 99 133' />
          </g>
          <g className='ghost-face' fill='#2d2335'>
            {success ? (
              <g
                fill='none'
                stroke='#2d2335'
                strokeWidth='5.5'
                strokeLinecap='round'
              >
                <path d='M52 65Q58 55 64 65M83 65Q89 55 95 65' />
              </g>
            ) : (
              <g className='ghost-eyes'>
                <rect x='52' y='53' width='11' height='24' rx='5.5' />
                <rect x='84' y='53' width='11' height='24' rx='5.5' />
                <g className='ghost-eye-glints' fill='#fff5e9'>
                  <circle cx='56' cy='58.5' r='2' />
                  <circle cx='88' cy='58.5' r='2' />
                </g>
              </g>
            )}
            {concerned && (
              <g stroke='#2d2335' strokeWidth='3.5' strokeLinecap='round'>
                <path d='M52 47L62 50M85 50L95 47' />
              </g>
            )}
            {thinking ? (
              <circle cx='73' cy='85' r='3.5' />
            ) : concerned ? (
              <path
                d='M66 89Q73 82 80 89'
                stroke='#2d2335'
                strokeWidth='3'
                strokeLinecap='round'
                fill='none'
              />
            ) : success || expression === "chat" ? (
              <path d='M64 81Q74 85 83 81Q81 93 74 93Q67 93 64 81Z' />
            ) : (
              <path
                d='M66 82Q73 90 80 82'
                stroke='#2d2335'
                strokeWidth='3'
                strokeLinecap='round'
                fill='none'
              />
            )}
            <g fill='#ec6858' opacity='.85'>
              <ellipse cx='47' cy='83' rx='5' ry='2.5' />
              <ellipse cx='100' cy='83' rx='5' ry='2.5' />
            </g>
          </g>
          {working && (
            <g
              className='ghost-laptop'
              stroke='#2d2335'
              strokeWidth='3'
              strokeLinejoin='round'
            >
              <path d='M51 97L120 97L111 127L43 127Z' fill='#43364e' />
              <path d='M40 127H112L116 132H40Z' fill='#2d2335' />
              <path
                d='M76 108L69 113L74 118M91 108L97 113L90 118M85 105L80 121'
                stroke='#ffb995'
                strokeWidth='3'
                strokeLinecap='round'
              />
              <g fill='#ff805f'>
                <ellipse
                  className='ghost-hand left'
                  cx='49'
                  cy='120'
                  rx='7'
                  ry='5'
                />
                <ellipse
                  className='ghost-hand right'
                  cx='112'
                  cy='120'
                  rx='7'
                  ry='5'
                />
              </g>
            </g>
          )}
          {expression === "chat" && (
            <g
              className='ghost-wave'
              fill='#ff805f'
              stroke='#2d2335'
              strokeWidth='3.5'
              strokeLinecap='round'
            >
              <path d='M32 92Q17 91 12 75Q9 67 15 65Q20 64 22 73L25 79Q27 67 32 70Q37 72 33 85L39 91Z' />
            </g>
          )}
        </g>
        {thinking && (
          <g className='ghost-thought' fill='#8c79d2'>
            <circle cx='112' cy='25' r='3' />
            <circle cx='121' cy='17' r='4' />
            <circle cx='133' cy='12' r='5' />
          </g>
        )}
        {success && (
          <g className='ghost-sparkles' fill='#eab84d'>
            <path d='M118 11L121 19L129 22L121 25L118 33L115 25L107 22L115 19Z' />
            <path d='M18 37L20 42L25 44L20 46L18 51L16 46L11 44L16 42Z' />
          </g>
        )}
        {concerned && (
          <g
            className='ghost-alert'
            stroke='#a63543'
            strokeWidth='4'
            strokeLinecap='round'
          >
            <path d='M123 14V25M123 31V32' />
          </g>
        )}
      </svg>
    </span>
  );
}
