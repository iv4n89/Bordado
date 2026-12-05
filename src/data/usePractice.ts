import { useEffect, useState } from 'react';
import { toPractice, threadTotals } from '../analyze/suggest';
import { practice as builtIn, type Practice } from '../practice';
import { getMine, isMine } from './mine';

/** Una práctica de la app o un patrón propio. undefined = cargando, null = no existe. */
export function usePractice(id: string): Practice | null | undefined {
  const [p, setP] = useState<Practice | null | undefined>(() => (isMine(id) ? undefined : (builtIn(id) ?? null)));
  useEffect(() => {
    if (!isMine(id)) {
      setP(builtIn(id) ?? null);
      return;
    }
    let live = true;
    setP(undefined);
    getMine(id)
      .then((m) => {
        if (!live) return;
        if (!m) return setP(null);
        const pr = toPractice(m);
        pr.amounts = Object.fromEntries(
          threadTotals(m).map((t) => [t.dmc.code, `${t.pieces} trozo${t.pieces === 1 ? '' : 's'} de 40 cm · ${t.skeins < 0.95 ? 'menos de 1 madeja' : Math.ceil(t.skeins) === 1 ? '1 madeja' : `${Math.ceil(t.skeins)} madejas`}`]),
        );
        setP(pr);
      })
      .catch(() => live && setP(null));
    return () => {
      live = false;
    };
  }, [id]);
  return p;
}
