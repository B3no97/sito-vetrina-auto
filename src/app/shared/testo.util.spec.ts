import {
  corrispondeRicerca,
  formattaDescrizione,
  formattaMarca,
  formattaNome,
  normalizzaChiave
} from './testo.util';

describe('testo.util', () => {
  it('normalizzaChiave ignora maiuscole, accenti e spazi doppi', () => {
    expect(normalizzaChiave('  CITROËN   C3 ')).toBe('citroen c3');
  });

  it('formattaMarca unifica le scritture diverse', () => {
    expect(formattaMarca('FIAT')).toBe('Fiat');
    expect(formattaMarca('fiat')).toBe('Fiat');
    expect(formattaMarca('Fiat')).toBe('Fiat');
    expect(formattaMarca('bmw')).toBe('BMW');
    expect(formattaMarca('MERCEDES-BENZ')).toBe('Mercedes-Benz');
    expect(formattaMarca('Alfa Romeo')).toBe('Alfa Romeo');
  });

  it('formattaNome sistema i modelli tutti maiuscoli o minuscoli', () => {
    expect(formattaNome('FIAT DOBLO')).toBe('Fiat Doblo');
    expect(formattaNome('iveco daily')).toBe('Iveco Daily');
    expect(formattaNome('SERIE 850M')).toBe('Serie 850M');
    expect(formattaNome('C400X')).toBe('C400X');
    expect(formattaNome('CR-V')).toBe('CR-V');
    expect(formattaNome('Compass')).toBe('Compass');
    expect(formattaNome('')).toBe('');
  });

  it('formattaDescrizione sistema solo il testo tutto maiuscolo', () => {
    expect(formattaDescrizione('AUTO TENUTA BENISSIMO. TAGLIANDI REGOLARI, ABS ED ESP.'))
      .toBe('Auto tenuta benissimo. Tagliandi regolari, ABS ed ESP.');
    expect(formattaDescrizione('Ottima auto, Tagliandi regolari')).toBe('Ottima auto, Tagliandi regolari');
    expect(formattaDescrizione(null)).toBe('');
  });

  it('corrispondeRicerca richiede tutte le parole, in campi diversi', () => {
    const campi = ['Jeep', 'Compass', 2018, 'Diesel'];
    expect(corrispondeRicerca('jeep compass', campi)).toBeTrue();
    expect(corrispondeRicerca('compass diesel 2018', campi)).toBeTrue();
    expect(corrispondeRicerca('jeep renegade', campi)).toBeFalse();
    expect(corrispondeRicerca('', campi)).toBeTrue();
  });
});
