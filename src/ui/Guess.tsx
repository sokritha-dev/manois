import { CATALOG } from '../engine/catalog';
import { useStore } from '../state/store';
import { Icon } from './icons';
import { PartArt } from './PartArt';

/** One question before the first test of a chapter. People remember better what they tried to predict. */
export function Guess() {
  const design = useStore((s) => s.design);
  const { answer, setAsks } = useStore.getState();
  return (
    <div className="guess">
      <p>The test sends one minute of traffic through your design. Look at it once more, then choose.</p>
      <div className="guess-options">
        <button className="fine" data-first onClick={() => answer({ id: null, name: 'Nothing' })}><span className="fine-mark"><Icon name="check" size={30} /></span><b>Nothing</b><small>My design will pass</small></button>
        {design.nodes.map((n) => (
          <button key={n.id} className={`family-${CATALOG[n.kind].family}`} onClick={() => answer({ id: n.id, name: n.name })}><PartArt kind={n.kind} size={78} /><b>{n.name}</b></button>
        ))}
      </div>
      <div className="row">
        <button onClick={() => answer()}>Skip, just run the test</button>
        <button className="link" onClick={() => { setAsks(false); answer(); }}>Do not ask me again</button>
      </div>
    </div>
  );
}
