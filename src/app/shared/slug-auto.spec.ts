import { idDaParametro, slugAuto, slugTesto } from './slug-auto';

describe('slug-auto', () => {
  it('crea lo slug con id, marca, modello e anno', () => {
    expect(slugAuto(20, 'Jeep', 'Compass', 2018)).toBe('20-jeep-compass-2018');
  });

  it('toglie accenti e simboli e omette l\'anno se manca', () => {
    expect(slugAuto(5, 'Citroën', 'C3 Picasso 1.6 HDi', 0)).toBe('5-citroen-c3-picasso-1-6-hdi');
    expect(slugTesto('  Mercedes-Benz / Classe A  ')).toBe('mercedes-benz-classe-a');
  });

  it('senza marca e modello resta solo l\'id', () => {
    expect(slugAuto(9, '', '', null)).toBe('9');
  });

  it('riconosce l\'id sia nei vecchi che nei nuovi indirizzi', () => {
    expect(idDaParametro('20')).toBe(20);
    expect(idDaParametro('20-jeep-compass-2018')).toBe(20);
    expect(idDaParametro('jeep-20')).toBeNaN();
    expect(idDaParametro('')).toBeNaN();
    expect(idDaParametro(null)).toBeNaN();
  });
});
