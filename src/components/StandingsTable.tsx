import type { Standing } from '../types/football';

interface StandingsTableProps {
  standings: Standing[];
  competitionName: string;
}

export function StandingsTable({ standings, competitionName }: StandingsTableProps) {
  if (standings.length === 0) {
    return (
      <section className="standings-card">
        <h3>Tabla de Posiciones</h3>
        <p className="empty-state">No hay tabla disponible para esta vista.</p>
      </section>
    );
  }

  return (
    <section className="standings-card">
      <div className="standings-header">
        <h3>Tabla · {competitionName}</h3>
        <span className="standings-sub">Actualización automática</span>
      </div>

      <div className="table-wrap">
        <table className="standings-table">
          <thead>
            <tr>
              <th>#</th>
              <th className="col-team">Equipo</th>
              <th>PJ</th>
              <th>G</th>
              <th>E</th>
              <th>P</th>
              <th>DG</th>
              <th>PTS</th>
              <th className="col-form">Info / Racha</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((row) => {
              const rawForm = (row.form ?? '').trim();
              const isWdlSeries = /^[WDL](,[WDL])*$/i.test(rawForm);
              return (
                <tr key={row.team.id}>
                  <td className="pos-cell">
                    <span className={`pos-dot ${row.position <= 4 ? 'ucl' : ''}`}>{row.position}</span>
                  </td>
                  <td className="col-team">
                    <div className="standing-team">
                      {row.team.crestUrl && (
                        <img src={row.team.crestUrl} alt="" className="standing-crest" />
                      )}
                      <span>{row.team.shortName}</span>
                    </div>
                  </td>
                  <td>{row.playedGames}</td>
                  <td>{row.won}</td>
                  <td>{row.draw}</td>
                  <td>{row.lost}</td>
                  <td className={row.goalDifference > 0 ? 'gd-pos' : row.goalDifference < 0 ? 'gd-neg' : ''}>
                    {row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}
                  </td>
                  <td className="pts-cell">{row.points}</td>
                  <td className="col-form">
                    {isWdlSeries ? (
                      <div className="form-pills">
                        {rawForm
                          .split(',')
                          .slice(-5)
                          .map((f, idx) => (
                            <span key={idx} className={`form-pill form-${f.toLowerCase()}`}>
                              {f}
                            </span>
                          ))}
                      </div>
                    ) : rawForm ? (
                      <span className="form-tag">{rawForm}</span>
                    ) : (
                      <span className="form-tag">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
