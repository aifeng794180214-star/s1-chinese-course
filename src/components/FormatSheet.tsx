import type { FormatSample } from '../types';

export function FormatSheet({ sample }: { sample: FormatSample }) {
  return (
    <figure className="paper">
      <figcaption>
        <h3>{sample.title}</h3>
        {sample.caption && <p className="note">{sample.caption}</p>}
      </figcaption>
      <div className="paper-sheet" aria-label={sample.title}>
        {sample.blocks.map((block, index) => (
          <div className={`fmt ${block.align}`} key={`${block.role}-${index}`}>
            <span className="role">{block.role}</span>
            <p>{block.text}</p>
          </div>
        ))}
      </div>
      {sample.notes?.map((note) => <p className="tip" key={note}>{note}</p>)}
    </figure>
  );
}
