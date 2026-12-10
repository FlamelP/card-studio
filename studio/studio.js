/* Card Conjurer · Studio
   Sostituisce i controlli di sistema del browser con componenti nella pagina:
   menu a tendina, selettori colore, caricamento file e finestre di dialogo.
   Non modifica i file originali: si carica dopo creator-23.js e ne rimpiazza
   solo le funzioni che aprivano finestre di sistema. */
// Gli script delle cornici (js/frames) sono caricati da Card Conjurer senza versione e il browser
// li tiene in cache: aggiungo un contrassegno, da cambiare quando si modifica uno di quei file.
(() => {
  const FRAMES_VERSION = '2026-12-10a';
  const load = window.loadScript;
  if (typeof load !== 'function' || load.studio) return;
  window.loadScript = function (path) {
    // Pacchetto senza nome ("/js/frames/pack.js"): Card Conjurer lo chiede quando un gruppo inizia con
    // un'intestazione vuota (Showcase). Il file non esiste e l'errore faceva comparire "Una parte di Card
    // Conjurer non si è caricata": lo salto.
    if (typeof path === 'string' && /^\/js\/frames\/pack\.js(?:\?|$)/.test(path)) return Promise.resolve();
    if (typeof path === 'string' && path.startsWith('/js/frames/') && !path.includes('?')) path += '?v=' + FRAMES_VERSION;
    const before = document.head.lastElementChild;
    const r = load.call(this, path);
    // Quale pacchetto ha appena finito di caricarsi (window.__studioPackLoaded): alcuni pacchetti condividono le
    // immagini (Class e Case, Prototype e le normali), quindi aspettare un'immagine non basta.
    const el = document.head.lastElementChild;
    const m = String(path).match(/\/pack([^/?]+)\.js(?:\?|$)/);
    if (m && el && el !== before && el.tagName === 'SCRIPT') el.addEventListener('load', () => { window.__studioPackLoaded = m[1]; });
    // Una promessa che si risolve a script caricato: i pacchetti presi da cardconjurer.app fanno
    // "await loadScript(...)" e poi usano subito le funzioni dello script (es. Stazioni → versionStation.js).
    if (el && el !== before && el.tagName === 'SCRIPT') return new Promise(ok => { el.addEventListener('load', () => ok(r)); el.addEventListener('error', () => ok(r)); });
    return r;
  };
  window.loadScript.studio = true;
})();

(() => {
  'use strict';

  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const fire = (node, ...types) => types.forEach(t => node.dispatchEvent(new Event(t, { bubbles: true })));
  /* Testi dell'interfaccia, raccolti per lingua (in futuro: selettore di lingua). */
  const I18N = {
    it: {
      'tb.italic': 'Corsivo (seleziona il testo prima)',
      'tb.bold': 'Grassetto (seleziona il testo prima)',
      'tb.style': 'Stile',
      'tb.style.cardname': 'Nome carta',
      'tb.style.dash': 'Trattino lungo —',
      'tb.style.flavor': 'Testo di colore',
      'tb.style.divider': 'Linea separatrice',
      'tb.style.lns': 'A capo senza spazio',
      'tb.keywords': 'Parole chiave',
      'tb.keywords.reminder': 'Con testo di promemoria',
      'tb.phrases': 'Frasi',
      'tb.symbols': 'Simboli',
      'tb.symbols.hybrid': 'Ibrido',
      'tb.symbols.phyrexian': 'Phyrexiano',
      'tb.symbols.other': 'Energia e neve',
      'tb.symbols.loyalty': 'Fedeltà',
      'tb.symbols.all': 'Tutti',
      'tb.undo': 'Annulla (⌘Z)',
      'tb.redo': 'Ripeti (⇧⌘Z)',
      'sheet.untitled': 'Carta senza nome',
      'sheet.size': '63 × 88 mm',
      'sheet.sizeLand': '88 × 63 mm',
      'faces.label': 'Faccia della carta',
      'faces.front': 'Fronte',
      'faces.back': 'Retro',
      'faces.icon': 'Icona della trasformazione',
      'faces.kind': 'Questa faccia',
      'struct.title': 'Struttura',
      'struct.single': 'Una faccia',
      'struct.dfc': 'Bifronte',
      'struct.modal': 'Modale',
      'struct.leaveTitle': 'Cambiare struttura?',
      'struct.leave': 'L\'altra faccia della carta verrà eliminata.',
      'struct.leaveOk': 'Elimina l\'altra faccia',
      'type.title': 'Tipo di carta',
      'meld.label': 'Parti della fusione',
      'meld.type': 'Fusione',
      'meld.kind': 'Tipo di questa parte',
      'meld.leaveTitle': 'Tornare a una carta sola?',
      'meld.leave': 'Le altre due parti della fusione verranno eliminate.',
      'meld.leaveOk': 'Elimina le parti',
      'fuse.name': 'Fuse',
      'fuse.hint': 'Barra in basso per lanciare le due metà insieme',
      'split.format': 'Formato',
      'split.classic': 'Classica',
      'split.aftermath': 'Aftermath',
      'half.right': 'Metà destra',
      'half.left': 'Metà sinistra',
      'half.top': 'Metà in alto',
      'half.bottom': 'Metà in basso',
      'split.hint': 'Gira la carta in orizzontale per leggerla: la metà in alto è quella destra. I testi delle due metà sono nella scheda Testo.',
      'split.hintAftermath': 'La metà in basso si legge girando la carta. I testi delle due metà sono nella scheda Testo.',
      'meld.part': 'Parte {n}',
      'meld.result': 'Carta unita',
      'faces.kindFront': 'Tipo del fronte',
      'faces.kindBack': 'Tipo del retro',
      'faces.kindCard': 'Creatura o magia',
      'faces.kindPw': 'Planeswalker',
      'faces.kindSaga': 'Saga',
      'faces.kindBattle': 'Battaglia',
      'faces.failed': 'Non sono riuscito a preparare l\'altra faccia. Riprova tra un attimo.',
      'sheet.saving': 'Salvataggio in corso…',
      'sheet.saved': 'Salvata automaticamente',
      'help.label': 'Spiegazione',
      'pw.abilities': 'Abilità',
      'saga.chapters': 'Capitoli',
      'split.area.mana': 'Costo di mana',
      'split.area.title': 'Nome',
      'split.area.type': 'Tipo',
      'split.area.rules': 'Testo',
      'split.side.left': '{area} a sinistra',
      'split.side.right': '{area} a destra',
      'split.side.top': '{area} in alto',
      'split.side.bottom': '{area} in basso',
      'codec.caseText': 'Testo',
      'station.badge': 'Soglia dell\'insegna (es. 12+)',
      'station.area.text': 'Testo',
      'station.area.first': 'Prima soglia',
      'station.area.last': 'Ultima soglia',
      'codec.caseSolve': 'Per risolvere',
      'codec.caseSolved': 'Risolto',
      'codec.classReminder': 'Promemoria',
      'codec.classLevel1': 'Livello 1',
      'codec.roomName': 'Nome della stanza',
      'plane.defaultRules': 'Ogniqualvolta si scatena il caos, ',
      'dungeon.rooms': 'Stanze',
      'dungeon.roomN': 'Stanza {n}',
      'dungeon.defEntrance': 'Ingresso',
      'dungeon.defLast': 'Stanza finale',
      'dungeon.defEffect': 'Effetto.',
      'dungeon.wallsTitle': 'Muri del dungeon',
      'dungeon.wallsHint': 'Stanze, effetti e uscite si cambiano nella scheda Testo, alla voce Stanze.',
      'dungeon.hint': 'Per ogni stanza scegli dove si va dopo: la pianta si ridisegna da sola.',
      'dungeon.exits0': 'Fine',
      'dungeon.exits1': '1 uscita',
      'dungeon.exitsN': '{n} uscite',
      'dungeon.pickTitle': 'Da qui si va in',
      'dungeon.pickHint': 'Puoi sceglierne più di una.',
      'dungeon.pickNone': 'Nessuna stanza più avanti.',
      'dungeon.add': '+ Aggiungi stanza',
      'dungeon.newRoom': 'Nuova stanza',
      'dungeon.remove': 'Togli la stanza',
      'dungeon.empty': 'Stanza senza nome',
      'codec.roomEffect': 'Effetto',
      'ui.sovrascrivi': 'Sovrascrivi',
      'ui.tieni_entrambe': 'Tieni entrambe',
      'ui.nessun_risultato': 'Nessun risultato',
      'ui.usa': 'Usa',
      'ui.carica_file': 'Carica file',
      'ui.altre_opzioni': 'Altre opzioni',
      'ui.data': 'Data',
      'ui.immagini': 'Immagini',
      'ui.guida': 'Guida',
      'ui.spostamento': 'Spostamento',
      'ui.espansione': 'Espansione',
      'ui.filetto': 'Filetto',
      'ui.titolo': 'Titolo',
      'ui.terzo_centrale': 'Terzo centrale',
      'ui.tap_e_stap': 'TAP e STAP',
      'ui.mana_variabile': 'Mana variabile',
      'ui.energia': 'Energia',
      'ui.effetto': 'Effetto',
      'ui.meno_1': 'Meno 1',
      'ui.valori_speciali': 'Valori speciali',
      'ui.infinito': 'Infinito',
      'ui.mezzo': 'Mezzo',
      'ui.normale': 'Normale',
      'ui.divisa': 'Divisa',
      'ui.fusa': 'Fusa',
      'ui.avventura': 'Avventura',
      'ui.planeswalker': 'Planeswalker',
      'ui.saga': 'Saga',
      'ui.bifronte': 'Bifronte',
      'ui.modale': 'Modale',
      'ui.pedina': 'Pedina',
      'ui.promemoria_fuse': 'Promemoria Fuse',
      'ui.fazione': 'Fazione',
      'ui.aspetto': 'Aspetto',
      'ui.rimuovi': 'Rimuovi',
      'ui.maschere': 'Maschere',
      'upload.manyMsg': 'Stai caricando {n} immagini. Continuare?',
      // Testi dell'interfaccia spostati dal codice (2026-12-08): chiavi "ui.*" generate dal testo.
      'ui.bordo_della_corona': 'Bordo della corona',
      'ui.cornice': 'Cornice',
      'ui.forza_costituzione': 'Forza/Costituzione',
      'ui.corona_leggendaria': 'Corona leggendaria',
      'ui.corona_interna': 'Corona interna',
      'ui.barra_del_titolo': 'Barra del titolo',
      'ui.salva_carta': 'Salva carta',
      'ui.con_quale_nome_vuoi_salvarla': 'Con quale nome vuoi salvarla?',
      'ui.salva': 'Salva',
      'ui.annulla': 'Annulla',
      'ui.nome_gia_usato': 'Nome già usato',
      'ui.spazio_esaurito': 'Spazio esaurito',
      'ui.lo_spazio_per_i_salvataggi': 'Lo spazio per i salvataggi (5 MB) è pieno e la carta non è stata salvata. Scarica tutte le carte salvate, poi eliminale per liberare spazio. Lo spazio si riempie soprattutto con immagini grandi caricate dal computer: metterle nella cartella local_art evita il problema.',
      'ui.eliminare_la_carta': 'Eliminare la carta?',
      'ui.elimina': 'Elimina',
      'ui.eliminare_tutte_le_carte': 'Eliminare tutte le carte?',
      'ui.elimina_tutto': 'Elimina tutto',
      'ui.cerca': 'Cerca…',
      'ui.codice_colore': 'Codice colore',
      'ui.formato_non_supportato': 'Formato non supportato.',
      'ui.cartella': 'Cartella',
      'ui.carica_immagine': 'Carica immagine',
      'ui.trascina_qui_un_immagine': 'Trascina qui un\'immagine',
      'ui.trascina_qui_il_file': 'Trascina qui il file',
      'ui.o_selezionala_e_incolla_con': 'o selezionala e incolla con ⌘V',
      'ui.esportato_da_download_all': 'esportato da "Download All"',
      'ui.scegli_dalla_cartella': 'Scegli dalla cartella',
      'ui.sposta_e_ridimensiona': 'Sposta e ridimensiona',
      'ui.riquadro_selezionato': 'Riquadro selezionato',
      'ui.posizione_e_misure_dell_area': 'Posizione e misure dell\'area di testo',
      'ui.dimensione_testo': 'Dimensione testo',
      'ui.nascondi_promemoria': 'Nascondi promemoria',
      'ui.il_testo_tra_parentesi': 'Il testo tra parentesi',
      'ui.soprannome': 'Soprannome',
      'ui.forza_cost': 'Forza/Cost.',
      'ui.trascina_sulla_carta_per_spostare': 'Trascina sulla carta per spostare l\'illustrazione. Tieni premuto ⇧ per ridimensionarla, ctrl per ruotarla.',
      'ui.testo': 'Testo',
      'ui.illustrazione': 'Illustrazione',
      'ui.simbolo_dell_espansione': 'Simbolo dell\'espansione',
      'ui.filigrana': 'Filigrana',
      'ui.abilita_del_planeswalker': 'Abilità del planeswalker',
      'ui.per_ogni_abilita_altezza_del': 'Per ogni abilità: altezza del riquadro, costo di fedeltà (es. +1, −2, 0) e spostamento verticale del simbolo.',
      'ui.capitoli_della_saga': 'Capitoli della saga',
      'ui.per_ogni_capitolo_altezza_del': 'Per ogni capitolo: altezza del riquadro e quanti numeri di capitolo mostra.',
      'ui.livelli_della_classe': 'Livelli della classe',
      'ui.altezza_del_riquadro_di_ogni': 'Altezza del riquadro di ogni livello.',
      'ui.stanze_del_dungeon': 'Stanze del dungeon',
      'ui.una_stanza_per_riga_x': 'Una stanza per riga: X, Y, larghezza, altezza e poi le porte (facoltative), solo numeri separati da virgole.',
      'ui.barre_del_titolo_e_del': 'Barre del titolo e del tipo',
      'ui.codice_qr': 'Codice QR',
      'ui.abilita': 'Abilità ',
      'ui.livello': 'Livello ',
      'ui.inverti_i_colori_dei_riquadri': 'Inverti i colori dei riquadri',
      'ui.colore_dei_muri': 'Colore dei muri',
      'ui.altezza_della_barra_del_titolo': 'Altezza della barra del titolo',
      'ui.larghezza_della_barra_del_titolo': 'Larghezza della barra del titolo',
      'ui.larghezza_della_barra_del_tipo': 'Larghezza della barra del tipo',
      'ui.indirizzo_url_della_lista_del': 'Indirizzo (URL) della lista del mazzo',
      'ui.altezza': 'Altezza',
      'ui.fedelta': 'Fedeltà',
      'ui.capitoli': 'Capitoli',
      'ui.abilita_2': 'Abilità',
      'ui.capitolo': 'Capitolo',
      'ui.numero': 'Numero',
      'ui.rarita': 'Rarità',
      'ui.nota': 'Nota',
      'ui.lingua': 'Lingua',
      'ui.artista': 'Artista',
      'ui.anno': 'Anno',
      'ui.su_un_totale_di': 'Su un totale di',
      'ui.scala': 'Scala',
      'ui.scala_2': 'Scala %',
      'ui.rotazione': 'Rotazione °',
      'ui.opacita': 'Opacità %',
      'ui.tonalita': 'Tonalità',
      'ui.saturazione': 'Saturazione',
      'ui.luminosita': 'Luminosità',
      'ui.nessuna_maschera': 'Nessuna maschera',
      'ui.tipo': 'Tipo',
      'ui.bordo': 'Bordo',
      'ui.meta_destra': 'Metà destra',
      'ui.meta_sinistra': 'Metà sinistra',
      'ui.inserisce_il_nome_della_carta': 'Inserisce il nome della carta (oppure usa la tilde ~)',
      'ui.inserisce_un_trattino_lungo': 'Inserisce un trattino lungo',
      'ui.inizia_il_corsivo': 'Inizia il corsivo',
      'ui.termina_il_corsivo': 'Termina il corsivo',
      'ui.inizia_il_grassetto': 'Inizia il grassetto',
      'ui.termina_il_grassetto': 'Termina il grassetto',
      'ui.va_a_capo_senza_spazio': 'Va a capo senza spazio extra',
      'ui.va_a_capo_e_disegna': 'Va a capo e disegna la linea del testo di colore',
      'ui.va_a_capo_disegna_la': 'Va a capo, disegna la linea e passa al corsivo',
      'ui.corsivo_con_interlinea_stile_vecchio': 'Corsivo con interlinea, stile vecchio',
      'ui.allinea_a_sinistra': 'Allinea a sinistra',
      'ui.allinea_al_centro': 'Allinea al centro',
      'ui.allinea_a_destra': 'Allinea a destra',
      'ui.giustifica_a_sinistra': 'Giustifica a sinistra',
      'ui.giustifica_al_centro': 'Giustifica al centro',
      'ui.giustifica_a_destra': 'Giustifica a destra',
      'ui.distanza_dell_ombra_usa_shadow0': 'Distanza dell\'ombra (usa {shadow0} per toglierla)',
      'ui.colore_dell_ombra': 'Colore dell\'ombra',
      'ui.rientra_il_resto_del_paragrafo': 'Rientra il resto del paragrafo fin qui',
      'ui.toglie_il_rientro': 'Toglie il rientro',
      'ui.spaziatura_tra_le_lettere': 'Spaziatura tra le lettere',
      'ui.carte_con_tiro_di_dado': 'Carte con tiro di dado: il testo va in grassetto e i paragrafi si alternano ombreggiati',
      'ui.mana_generico_da_1_a': 'Mana generico (da 1 a 20)',
      'ui.mana_colorato_bianco_blu_nero': 'Mana colorato (bianco, blu, nero, rosso, verde)',
      'ui.mana_ibrido': 'Mana ibrido',
      'ui.mana_ibrido_phyrexiano': 'Mana ibrido phyrexiano',
      'ui.vecchi_simboli_di_tap': 'Vecchi simboli di TAP',
      'ui.icona_di_fedelta_1': 'Icona di fedeltà +1',
      'ui.icona_planeswalker': 'Icona planeswalker',
      'ui.simbolo_del_caos_planechase': 'Simbolo del caos (Planechase)',
      'ui.ibrido_e_phyrexiano_funzionano_solo': 'Ibrido e phyrexiano funzionano solo con W, U, B, R, G',
      'ui.codice': 'Codice',
      'ui.simboli_di_mana': 'Simboli di mana',
      'ui.formattazione_del_testo': 'Formattazione del testo',
      'ui.maschera': 'Maschera',
      'ui.maschera_limita_la_cornice_a': 'Maschera (limita la cornice a una parte della carta)',
      'ui.aggiungi_solo_in_una_parte': 'Aggiungi solo in una parte della carta',
      'ui.cornici': 'Cornici',
      'ui.url': 'URL',
      'ui.incolla_l_indirizzo_dell_immagine': 'Incolla l\'indirizzo dell\'immagine e premi Invio',
      'ui.piu_1': 'Più 1',
      'ui.forza': 'Forza',
      'ui.costituzione': 'Costituzione',
      'ui.asterisco_dipende_da_un_abilita': 'Asterisco: dipende da un\'abilità',
      'ui.uno_piu_asterisco': 'Uno più asterisco',
      'ui.asterisco_al_quadrato': 'Asterisco al quadrato',
      'ui.punto_di_domanda_un_set': 'Punto di domanda (Un-set)',
      'ui.soprannome_2': '+ Soprannome',
      'ui.aggiunge_un_soprannome_nella_barretta': 'Aggiunge un soprannome nella barretta sotto il nome',
      'ui.togli_soprannome': 'Togli soprannome',
      'ui.questa_cornice_non_ha_un': 'Questa cornice non ha un nome a cui aggiungere il soprannome.',
      'ui.piu_piccolo': 'Più piccolo',
      'ui.piu_grande': 'Più grande',
      'ui.bianco': 'Bianco',
      'ui.blu': 'Blu',
      'ui.nero': 'Nero',
      'ui.rosso': 'Rosso',
      'ui.verde': 'Verde',
      'ui.multicolore': 'Multicolore',
      'ui.artefatto': 'Artefatto',
      'ui.terra': 'Terra',
      'ui.cambiare_tipo_di_carta': 'Cambiare tipo di carta?',
      'ui.la_cornice_attuale_viene_sostituita': 'La cornice attuale viene sostituita. Testi e illustrazione restano.',
      'ui.cambia': 'Cambia',
      'ui.tipo_di_carta': 'Tipo di carta',
      'ui.non_sono_riuscito_a_caricare': 'Non sono riuscito a caricare le cornici. Riprova tra un attimo.',
      'ui.mana': 'Mana',
      'ui.nome': 'Nome',
      'ui.destra': 'Destra',
      'ui.sinistra': 'Sinistra',
      'ui.barra_del_soprannome': 'Barra del soprannome',
      'ui.nascondi_le_parti': 'Nascondi le parti',
      'ui.mostra_le_singole_parti': 'Mostra le singole parti',
      'ui.carte_divise_la_seconda_illustrazione': 'Carte divise: la seconda illustrazione si carica in Immagini e il simbolo dell\'espansione viene ruotato da solo.',
      'ui.aftermath_la_seconda_illustrazione_meta': 'Aftermath: la seconda illustrazione (metà in basso) si carica in Immagini.',
      'ui.oppure_incolla_un_indirizzo_url': 'Oppure incolla un indirizzo (URL) e premi Invio',
      'ui.adatta_alla_meta': 'Adatta alla metà',
      'ui.gira_di_90': 'Gira di 90°',
      'ui.togli': 'Togli',
      'ui.premi_invio_per_caricare': 'Premi Invio per caricare',
      'ui.adatta_alla_cornice': 'Adatta alla cornice',
      'ui.nome_della_carta_in_inglese': 'Nome della carta in inglese, es. Lightning Bolt',
      'ui.versione': 'Versione',
      'ui.quando_carichi_un_immagine': 'Quando carichi un\'immagine',
      'ui.posizione_e_dimensione': 'Posizione e dimensione',
      'ui.incolla_l_indirizzo_dell_immagine_2': 'Incolla l\'indirizzo dell\'immagine',
      'ui.carta_esistente': 'Carta esistente',
      'ui.bianco_e_nero': 'Bianco e nero',
      'ui.mostra_le_guide': 'Mostra le guide',
      'ui.testi_illustrazione_e_simboli': 'Testi, illustrazione e simboli',
      'ui.rimetti_al_suo_posto': 'Rimetti al suo posto',
      'ui.comune': 'Comune',
      'ui.non_comune': 'Non comune',
      'ui.rara': 'Rara',
      'ui.mitica': 'Mitica',
      'ui.incolla_l_indirizzo_del_simbolo': 'Incolla l\'indirizzo del simbolo',
      'ui.colore_a_sinistra': 'Colore a sinistra',
      'ui.colore_a_destra': 'Colore a destra',
      'ui.incolla_l_indirizzo_della_filigrana': 'Incolla l\'indirizzo della filigrana',
      'ui.colori_personalizzati': 'Colori personalizzati',
      'ui.posizione_e_dimensioni': 'Posizione e dimensioni',
      'ui.larghezza': 'Larghezza',
      'ui.usa_come_gomma_cancella_quello': 'Usa come gomma (cancella quello che c\'è sotto) ',
      'ui.mantieni_la_trasparenza_dei_livelli': 'Mantieni la trasparenza dei livelli sotto ',
      'ui.colore': 'Colore',
      'save.existsMsg': 'Esiste già una carta salvata come "{name}". Vuoi sovrascriverla? Se scegli "Tieni entrambe", alla nuova verrà aggiunto un numero.',
      'save.savedAs': 'Salvata come "{name}".',
      'save.deleteMsg': '"{name}" verrà eliminata dai salvataggi. Non si può annullare.',
      'save.deleteAllMsg': 'Verranno eliminate tutte le {n} carte salvate. Se vuoi tenerle, scaricale prima con "Download All". Non si può annullare.',
      'layers.parts': '{n} parti',
      'frames.group': 'Gruppo',
      'frames.packs': 'Cornici',
      'frames.addons': 'Aggiunte',
      'frames.addonPick': 'Corone, timbri, soprannomi…',
      'adv.title': 'Nome dell\'avventura',
      'adv.mana': 'Costo dell\'avventura',
      'adv.type': 'Tipo dell\'avventura',
      'adv.rules': 'Testo dell\'avventura',
      'adv.creatureRules': 'Testo della creatura',
      'art2.title': 'Seconda illustrazione (metà sinistra)',
      'art2.hint': 'L\'illustrazione qui sopra va nella metà destra. Questa va nella metà sinistra (quella in basso).',
      'art2.titleAftermath': 'Seconda illustrazione (metà in basso)',
      'art2.hintAftermath': 'L\'illustrazione qui sopra va nella metà in alto. Questa va nella metà in basso, girata.',
      'saga.add': '+ Aggiungi',
      'saga.merge': 'Capitoli di questo riquadro',
      'saga.pickTitle': 'Capitoli di questo riquadro',
      'saga.hint': 'Premi i numeri per mettere più capitoli nello stesso riquadro.',
      'saga.pickHint': 'Scegline quanti vuoi: un numero di un altro riquadro passa qui.',
      'saga.empty': 'Capitolo vuoto: scrivi il testo qui sotto',
      'saga.moveUp': 'Sposta in alto',
      'saga.moveDown': 'Sposta in basso',
      'saga.remove': 'Togli questo capitolo',
      'saga.textOf': 'Testo del capitolo {n}',
      'pw.add': '+ Aggiungi',
      'overframe.name': 'Illustrazione sopra la cornice',
      'overframe.hint': 'Mostra solo le parti coperte dalla maschera',
      'overframe.edit': 'Modifica maschera',
      'overframe.done': 'Fine',
      'overframe.paint': 'Pennello',
      'overframe.erase': 'Gomma',
      'overframe.size': 'Diametro del pennello',
      'overframe.undo': 'Annulla tratto',
      'overframe.clear': 'Svuota maschera',
      'overframe.help': 'Dipingi direttamente sulla carta. Puoi anche caricare una maschera PNG con trasparenza, nelle proporzioni dell’illustrazione.',
      'overframe.file': 'Carica maschera PNG',
      'overframe.fileError': 'Impossibile leggere la maschera PNG.',
      'pw.above': 'Testo sopra',
      'pw.below': 'Testo sotto',
      'pw.moveUp': 'Sposta in alto l’abilità {n}',
      'pw.moveDown': 'Sposta in basso l’abilità {n}',
      'pw.remove': 'Togli questa abilità',
      'pw.loyalty': 'Fedeltà iniziale',
      'pw.loyaltyHint': 'Il numero nello scudo in basso',
      'pw.less': 'Fedeltà più bassa',
      'pw.more': 'Fedeltà più alta',
      'pw.static': 'Nessun costo (abilità statica)',
      'pw.custom': 'Altro valore, es. +2 (poi Invio)',
      'pw.costTitle': 'Costo di fedeltà dell\'abilità',
      'pw.empty': 'Abilità vuota: scrivi il testo qui sotto',
      'pw.textOf': 'Testo dell\'abilità {n}',
      'pw.invert': 'Riquadri scuri',
      'pw.invertHint': 'Fasce delle abilità nere invece che chiare',
      'pw.format': 'Formato',
      'style.title': 'Stile',
      'style.classic': 'Classica',
      'style.extended': 'Arte estesa',
      'style.borderless': 'Senza bordo',
      'style.fullart': 'Full art',
      'pw.formatNormal': 'Normale',
      'pw.formatTall': 'Alto (più spazio)',
      'auto.name': 'Cornice automatica',
      'auto.hint': 'Colore, corona e F/C seguono costo di mana e tipo',
      'auto.offManual': 'Cornice automatica spenta: hai scelto una cornice a mano.',
      'info.show': 'Mostra le info in basso',
      'info.showHint': 'Numero, rarità, espansione, lingua e artista sulla carta',
      'info.newStyle': 'Stile recente',
      'info.newStyleHint': 'Come le carte uscite da Phyrexia: All Will Be One (2023) in poi',
      'info.star': 'Stella o punto',
      'info.starHint': 'Il segno tra espansione e lingua: ★ per le foil, • per le normali',
      'info.starBtn': 'Cambia',
      'info.serial': 'Numero di serie',
      'info.serialHint': 'Facoltativo, per esempio 001 su 500',
      'info.serialNum': 'Numero di serie',
      'info.serialTot': 'Totale',
      'info.serialPos': 'Posizione del numero di serie',
      'info.serialReset': 'Rimetti al suo posto',
      'info.scale': 'Scala',
      'info.importPanel': 'Importa anche le info in basso',
      'info.importPanelHint': 'Numero, rarità, espansione e artista della stampa scelta',
      'info.def': 'Info predefinite',
      'info.defHint': 'Usate per ogni nuova carta',
      'info.defSave': 'Usa queste',
      'info.defClear': 'Cancella',
      'info.area': 'Info in basso',
      'bar.download': 'Scarica immagine',
      'bar.save': 'Salva',
      'note.artist': 'Scrivi il nome dell\'artista prima di scaricare (Immagini > Illustrazione > Artista).',
      'note.storage': 'La memoria del browser (5 MB) è piena e la carta non è stata salvata. Da Le mie carte puoi fare un backup ed eliminare le carte vecchie.',
      'note.loadFail': 'Non sono riuscito ad aprire «{name}».',
      'note.script': 'Una parte di Card Conjurer non si è caricata. Ricarica la pagina.',
      'note.noCard': 'Nessuna carta trovata per «{name}» in {lang}.',
      'bar.more': 'Altri formati di download',
      'bar.png': 'PNG (qualità piena)',
      'bar.jpeg': 'JPEG (file più leggero)',
      'bar.newTab': 'Apri l\'immagine in una nuova scheda',
      'bar.printSheet': 'Stampa…',
      'print.front': 'fronte',
      'print.back': 'retro',
      'print.title': 'Foglio di stampa',
      'print.preparing': 'Preparo il foglio di stampa…',
      'print.close': 'Chiudi',
      'print.howDuplex': 'Due pagine: fronti e retri. Stampa fronte-retro, girando sul lato lungo, in scala 100% (dimensioni reali). Per un PDF scegli "Salva come PDF" come stampante.',
      'print.howSingle': 'Stampa in scala 100% (dimensioni reali) e ritaglia lungo i segni. Per un PDF scegli "Salva come PDF" come stampante.',
      'print.button': 'Stampa o salva come PDF',
      'bar.new': 'Nuova carta',
      'bar.newConfirm': 'La carta attuale verrà chiusa. Le modifiche non salvate andranno perse.',
      'bar.cancel': 'Annulla',
      'lang.label': 'Lingua di Studio',
      'codes.fontsizePt': 'Imposta il carattere a # punti',
      'codes.fontsize': 'Ingrandisce di # pixel (negativo per rimpicciolire, es. {fontsize-12})',
      'codes.fontcolor': 'Cambia il colore del testo (es. {fontcolor#00FF00})',
      'codes.permashift': 'Sposta il testo di # pixel a destra e $ in basso',
      'codes.up': 'Sposta in su di # pixel',
      'codes.down': 'Sposta in giù di # pixel',
      'codes.left': 'Sposta a sinistra di # pixel',
      'codes.right': 'Sposta a destra di # pixel',
      'codes.phyrexian': 'Mana phyrexiano',
      'codes.colorless': 'Mana incolore',
      'codes.snow': 'Mana neve',
      'codes.colorsNote': 'Colori: nomi HTML (green), esadecimali (#00FF00) o rgb(0,255,0)',
      'cards.button': 'Le mie carte',
      'cards.title': 'Le mie carte',
      'lib.all': 'Tutte le carte',
      'lib.noSet': 'Senza espansione',
      'lib.search': 'Cerca per nome o tipo',
      'lib.colorAll': 'Tutti', 'lib.colorW': 'Bianco', 'lib.colorU': 'Blu', 'lib.colorB': 'Nero', 'lib.colorR': 'Rosso',
      'lib.colorG': 'Verde', 'lib.colorM': 'Multicolore', 'lib.colorA': 'Incolore', 'lib.colorL': 'Terre',
      'lib.count1': '1 carta',
      'lib.countN': '{n} carte',
      'lib.empty': 'Nessuna carta salvata. Le carte che salvi con Salva compaiono qui.',
      'lib.emptyFilter': 'Nessuna carta corrisponde alla ricerca.',
      'lib.open': 'Apri',
      'lib.actions': 'Azioni',
      'lib.rename': 'Rinomina',
      'lib.duplicate': 'Duplica',
      'lib.move': 'Sposta in…',
      'lib.delete': 'Elimina',
      'lib.nameTaken': 'Esiste già una carta chiamata "{name}".',
      'lib.openFailed': 'Non sono riuscito ad aprire la carta',
      'lib.sets': 'Espansioni',
      'lib.thumbs': 'Preparo le anteprime… {n} di {t}',
      'lib.thumbFail.tainted': 'Anteprima non possibile: l\'illustrazione o il simbolo vengono da un sito che non ne permette la copia.',
      'lib.thumbFail.load': 'Anteprima non possibile: la carta non si apre.',
      'lib.thumbFail.nocanvas': 'Anteprima non possibile.',
      'lib.thumbFail.other': 'Anteprima non possibile.',
      'lib.backupDown': 'Scarica backup',
      'lib.backupUp': 'Carica backup',
      'lib.backupBad': 'File di backup non leggibile',
      'lib.backupDone': 'Caricate {n} carte dal backup.',
      'lib.newSet': '+ Nuova espansione',
      'lib.newSetTitle': 'Nuova espansione',
      'lib.editSet': 'Modifica espansione',
      'lib.setName': 'Nome',
      'lib.setCode': 'Codice (fino a 5 lettere, va sotto la carta)',
      'lib.setYear': 'Anno',
      'lib.setSymbol': 'Simbolo',
      'lib.symbolNone': 'Nessun simbolo',
      'lib.symbolHint': 'Un\'immagine sola, meglio SVG o PNG trasparente: i colori di comune, non comune, rara e mitica li fa Studio.',
      'lib.deleteSet': 'Elimina espansione',
      'lib.deleteSetMsg': 'L\'espansione "{name}" verrà eliminata. Le sue carte restano, senza espansione.',
      'pr.title': 'Stampa',
      'pr.list': 'Carte da stampare',
      'pr.addPh': 'Cerca una carta da stampare',
      'pr.addCurrent': '+ Carta aperta',
      'pr.addDeck': '+ Un mazzo…',
      'pr.clear': 'Svuota',
      'pr.empty': 'Nessuna carta. Cercane una qui sopra, aggiungi la carta aperta o un mazzo.',
      'pr.remove': 'Togli',
      'pr.paper': 'Foglio',
      'pr.paper.a4': 'A4', 'pr.paper.letter': 'Lettera', 'pr.paper.a3': 'A3', 'pr.paper.legal': 'Legal',
      'pr.orient': 'Orientamento',
      'pr.portrait': 'Verticale', 'pr.landscape': 'Orizzontale',
      'pr.size': 'Dimensione delle carte',
      'pr.sizeHint': '{w} × {h} mm',
      'pr.gap': 'Spazio tra le carte',
      'pr.gapMm': '{n} mm',
      'pr.extras': 'Sul foglio',
      'pr.marks': 'Segni di taglio',
      'pr.black': 'Sfondo nero',
      'pr.duplex': 'Fronte-retro',
      'pr.backs': 'Retro',
      'pr.backImg': 'Immagine per i retri',
      'pr.backImgHint': 'Va dietro le carte a una faccia. Le bifronti hanno già il loro retro.',
      'pr.backNone': 'Nessuna: le carte a una faccia restano senza retro.',
      'pr.backPick': 'Scegli immagine',
      'pr.backRemove': 'Togli',
      'pr.flip': 'Gira il foglio sul lato',
      'pr.flip.long': 'Lungo', 'pr.flip.short': 'Corto',
      'pr.offset': 'Sposta il retro (mm)',
      'pr.offsetHint': 'Se la stampante non allinea fronte e retro: millimetri verso destra (X) e verso il basso (Y).',
      'pr.summary': '{n} carte · {s} fogli',
      'pr.summary1': '1 carta · {s} fogli',
      'pr.perSheet': '{n} per foglio',
      'pr.tooBig': 'Le carte non entrano nel foglio: riduci la dimensione o scegli un foglio più grande.',
      'pr.print': 'Stampa',
      'pr.download': 'Scarica PDF',
      'pr.openedViewer': 'Il PDF si è aperto nel visore: stampalo da lì in scala 100%.',
      'pr.printing': 'Finestra di stampa aperta. Se non la vedi, usa Scarica PDF e stampa il file.',
      'pr.preparing': 'Preparo le carte… {n} di {t}',
      'pr.writing': 'Scrivo il PDF…',
      'pr.done': 'PDF pronto: {name}',
      'pr.failedTitle': 'Alcune carte non sono state stampate',
      'pr.failedMsg': '{list}. Se l\'illustrazione viene da un sito che non ne permette la copia, caricala dal computer.',
      'pr.front': 'Foglio {n} · fronte',
      'pr.back': 'Foglio {n} · retro',
      'pr.backOf': 'Retro di {name}',
      'pr.printDeck': 'Stampa',
      'pr.printCard': 'Stampa…',
      'pr.added': 'Aggiunta alla stampa.',
      'pr.howTo': 'Premi Stampa: si apre la finestra di stampa con i fogli già impaginati. Scegli scala 100% (dimensioni reali). Scarica PDF salva lo stesso file sul computer.',
      'pr.howToDuplex': 'Per il fronte-retro scegli "Fronte-retro" girando sul lato {side}.',
      'deck.title': 'Mazzi',
      'deck.new': '+ Nuovo mazzo',
      'deck.newTitle': 'Nuovo mazzo',
      'deck.defaultName': 'Nuovo mazzo',
      'deck.add': 'Aggiungi una carta',
      'deck.addPh.main': 'Cerca una carta da mettere nel mazzo',
      'deck.addPh.side': 'Cerca una carta da mettere in sideboard',
      'deck.addPh.cmd': 'Cerca il comandante',
      'deck.addIn': 'Aggiungi in',
      'deck.mine': 'Le tue carte',
      'deck.zone.main': 'Mazzo', 'deck.zone.side': 'Sideboard', 'deck.zone.cmd': 'Comandante',
      'deck.group.creature': 'Creature', 'deck.group.planeswalker': 'Planeswalker', 'deck.group.battle': 'Battaglie',
      'deck.group.land': 'Terre', 'deck.group.instant': 'Istantanei', 'deck.group.sorcery': 'Stregonerie',
      'deck.group.artifact': 'Artefatti', 'deck.group.enchantment': 'Incantesimi', 'deck.group.other': 'Altro',
      'deck.paste': 'Incolla lista',
      'deck.pasteTitle': 'Incolla una lista',
      'deck.pasteHint': 'Una carta per riga, es. "4 Lightning Bolt". Le righe "Sideboard" e "Commander" mandano lì le carte che seguono. Prima cerco tra le tue carte, poi su Scryfall.',
      'deck.pasteOk': 'Aggiungi al mazzo',
      'deck.pasting': 'Cerco le carte…',
      'deck.pasteDone': 'Aggiunte {n} carte.',
      'deck.notFound': 'Carte non trovate',
      'deck.notFoundMsg': 'Queste righe non corrispondono a nessuna carta: {list}',
      'deck.copy': 'Copia lista',
      'deck.copied': 'Lista copiata.',
      'deck.copyFail': 'Copia questa lista',
      'deck.rename': 'Rinomina mazzo',
      'deck.delete': 'Elimina mazzo',
      'deck.deleteMsg': 'Il mazzo "{name}" verrà eliminato. Le carte salvate restano.',
      'deck.empty': 'Il mazzo è vuoto. Cerca una carta qui sopra o incolla una lista.',
      'deck.meta': '{n} nel mazzo',
      'deck.metaSide': '{n} in sideboard',
      'deck.metaCmd': '{n} comandante',
      'deck.curve': 'Curva di mana',
      'deck.openEditor': 'Apri nell\'editor',
      'deck.toMain': 'Sposta nel mazzo',
      'deck.toSide': 'Sposta in sideboard',
      'deck.toCmd': 'Rendi comandante',
      'deck.remove': 'Togli dal mazzo',
      'deck.more': 'Una copia in più',
      'deck.less': 'Una copia in meno',
      'deck.addTo': 'Aggiungi al mazzo…',
      'deck.newFrom': 'Nuovo mazzo…',
      'deck.added': 'Aggiunta a "{name}".',
      'deck.notFoundOne': 'Carta non trovata su Scryfall: {name}',
      'deck.offline': 'Scryfall non risponde. Controlla la connessione.',
      'deck.deleted': 'Carta non più salvata in Studio',
      'import.button': 'Importa',
      'import.title': 'Importa una carta esistente',
      'import.nameLabel': 'Nome della carta, in inglese',
      'open.delete': 'Elimina',
      'nick.label': 'Soprannome',
      'nick.placeholder': 'Facoltativo: compare nella barretta sotto il nome',
      'nick.noTitle': 'Questa cornice non ha un nome a cui aggiungere il soprannome.',
      'area.label.pt': 'Forza/Costituzione',
      'area.label.mana': 'Costo di mana',
      'area.label.short': 'Valore',
      'area.label.line': 'Testo',
      'area.label.rich': 'Testo',
      'area.hint.title': 'Il nome della carta, su una riga. Se è lungo si rimpicciolisce da solo e non passa sotto il costo di mana.',
      'area.hint.type': 'Tipo e sottotipo, per esempio Creatura — Drago. Si ferma da solo prima del simbolo dell\'espansione.',
      'area.hint.nickname': 'Il soprannome compare nella barretta sotto il nome.',
      'area.hint.line': 'Testo su una sola riga: se è lungo si rimpicciolisce da solo.',
      'area.hint.mana': 'Clicca i simboli per inserirli nell\'ordine in cui compaiono sulla carta. Puoi anche scriverli, per esempio {2}{r}{r}.',
      'area.hint.short': 'Il numero nel riquadro, per esempio 4.',
      'area.hint.pt': 'Usa − e + oppure scrivi il valore. I pulsanti sotto inseriscono i valori speciali come * o X.',
      'area.hint.rich': 'Usa la barra qui sopra per inserire simboli, parole chiave e frasi nel punto del cursore. Per corsivo e grassetto seleziona prima le parole.',
      'folder.close': 'Chiudi',
      'folder.refresh': 'Aggiorna',
      'folder.change': 'Cambia cartella',
      'folder.useLocal': 'Usa local_art',
      'folder.loading': 'Caricamento…',
      'folder.noImages': 'In questa cartella non ci sono immagini.',
      'folder.empty': 'La cartella local_art è vuota.',
      'folder.allow': 'Consenti l\'accesso',
      'folder.askAgain': 'Il browser chiede di nuovo il permesso di leggere questa cartella.',
      'folder.blocked': 'Chrome non apre le cartelle Inizio, Documenti, Scrivania e Download intere, né quelle di sistema. Scegli una loro sottocartella, per esempio Documenti/Carte.',
      'folder.saved': 'scelta da te, ricordata anche dopo aver chiuso il browser.',
      'folder.session': 'questo browser non può ricordarla: andrà scelta di nuovo dopo aver ricaricato la pagina.',
      'folder.local': 'la cartella CardConjurer/local_art. Puoi sceglierne un\'altra qui sotto.',
      'folder.kind.art': 'Cartella delle illustrazioni',
      'folder.kind.symbol': 'Cartella dei simboli',
      'folder.kind.watermark': 'Cartella delle filigrane',
      'folder.kind.frame': 'Cartella delle cornici',
      'folder.kind.other': 'Cartella dei file',
      'setfind.placeholder.symbol': 'Nome o codice, es. Kaldheim o KHM',
      'setfind.placeholder.watermark': 'Nome o codice dell\'espansione, es. Kaldheim',
      'setfind.none': 'Nessuna espansione trovata',
      'setfind.hint': 'Scrivi il nome o la sigla. La sigla è stampata in basso a sinistra sulle carte uscite dal 2015.',
      'cardfind.none': 'Nessuna carta con questo nome',
      'cardfind.offline': 'Scryfall non risponde: controlla la connessione',
      'setfind.online': 'Simbolo non incluso in Card Conjurer: viene preso da Hexproof (serve internet)',
      'frame.selected': 'Selezionata: ',
      'frame.withMask': ', maschera ',
      'save.failed': 'Salvataggio automatico non riuscito: la memoria del browser è piena.',
      'layers.empty': 'Nessun livello. Scegli una cornice qui sopra e premi Aggiungi alla carta.',
      'img.which': 'Quale immagine vuoi modificare?',
      'img.art': 'Illustrazione',
      'img.setSymbol': 'Simbolo',
      'img.watermark': 'Filigrana',
      'tb.mana.w': 'Bianco', 'tb.mana.u': 'Blu', 'tb.mana.b': 'Nero', 'tb.mana.r': 'Rosso', 'tb.mana.g': 'Verde',
      'tb.mana.c': 'Incolore', 'tb.mana.x': 'X', 'tb.mana.t': 'TAP', 'tb.mana.untap': 'STAP',
      'tb.mana.e': 'Energia', 'tb.mana.s': 'Neve',
      // Testo che finisce sulla carta
      'card.modal': 'Scegli uno —',
      'card.modal.label': 'Scegli uno — (elenco puntato)',
      'card.phrases': [
        ['Quando entra nel campo di battaglia', 'Quando {cardname} entra nel campo di battaglia, '],
        ['Ogni volta che attacca', 'Ogni volta che {cardname} attacca, '],
        ['Quando muore', 'Quando {cardname} muore, '],
        ['All\'inizio del tuo mantenimento', 'All\'inizio del tuo mantenimento, '],
        ['{T}: Aggiungi…', '{t}: Aggiungi '],
        ['Sacrifica: …', 'Sacrifica {cardname}: '],
        ['Pesca una carta.', 'Pesca una carta.'],
        ['Fino alla fine del turno', ' fino alla fine del turno.'],
      ],
      // Testi di promemoria ufficiali in italiano, presi dalle carte stampate in italiano (Scryfall, dicembre 2026).
      'card.keywords': [
        ['Volare', 'Questa creatura non può essere bloccata tranne che da creature con volare o raggiungere.'],
        ['Raggiungere', 'Questa creatura può bloccare le creature con volare.'],
        ['Travolgere', 'Questa creatura può infliggere il danno da combattimento in eccesso al giocatore o al planeswalker che sta attaccando.'],
        ['Tocco letale', 'Qualsiasi danno che questa creatura infligge a una creatura è sufficiente a distruggerla.'],
        ['Legame vitale', 'Il danno inflitto da questa creatura ti fa anche guadagnare altrettanti punti vita.'],
        ['Attacco improvviso', 'Questa creatura infligge danno da combattimento prima delle creature senza attacco improvviso.'],
        ['Doppio attacco', 'Questa creatura infligge sia danno da combattimento da attacco improvviso che danno da combattimento regolare.'],
        ['Rapidità', 'Questa creatura può attaccare e {t} non appena entra sotto il tuo controllo.'],
        ['Cautela', 'Questa creatura attacca senza TAPpare.'],
        ['Minacciare', 'Questa creatura non può essere bloccata tranne che da due o più creature.'],
        ['Difensore', 'Questa creatura non può attaccare.'],
        ['Lampo', 'Puoi lanciare questa magia in ogni momento in cui potresti lanciare un istantaneo.'],
        ['Anti-malocchio', 'Questa creatura non può essere bersaglio di magie o abilità controllate dai tuoi avversari.'],
        ['Indistruttibile', 'Il danno e gli effetti che dicono "distruggi" non distruggono questa creatura.'],
        ['Velo', 'Questa creatura non può essere bersaglio di magie o abilità.'],
        ['Prodezza', 'Ogniqualvolta lanci una magia non creatura, questa creatura prende +1/+1 fino alla fine del turno.'],
      ],
    },
  };
  /* Lingue: quelle in cui si stampa Magic (codici di Scryfall). L'italiano è qui sopra ed è la base: ogni testo
     che manca in un'altra lingua resta in italiano. Le altre lingue stanno in studio/lang/<codice>.js (build.sh le
     collega a index.html da solo), nel formato di studio/lang/_modello.js:
       window.STUDIO_I18N.<codice> = { name, strings: { chiave: testo }, cc: { texts, exact, placeholders, optionText, frameColors } }
     "strings" traduce le chiavi di I18N.it; "cc" traduce i testi originali (inglesi) di Card Conjurer che Studio
     sostituisce. La lingua scelta resta nel browser (localStorage "studio-lang"); window.__studioSetLang('en') la cambia. */
  const LANGUAGES = [['it', 'Italiano'], ['en', 'English'], ['es', 'Español'], ['fr', 'Français'], ['de', 'Deutsch'], ['pt', 'Português'],
    ['ja', '日本語'], ['ko', '한국어'], ['ru', 'Русский'], ['zhs', '简体中文'], ['zht', '繁體中文']];
  const EXTRA_LANGS = (typeof window.STUDIO_I18N === 'object' && window.STUDIO_I18N) || {};
  Object.entries(EXTRA_LANGS).forEach(([code, d]) => { if (d && d.strings) I18N[code] = d.strings; });
  // Lingua: quella scelta in Studio; la prima volta quella del browser (zh-TW/HK → cinese tradizionale), altrimenti inglese.
  const LANG = (() => {
    try {
      const v = localStorage.getItem('studio-lang'); if (v && I18N[v]) return v;
      // Chi usava già Studio (in italiano) prima delle lingue resta in italiano.
      if (Object.keys(localStorage).some(k => k.startsWith('studio-') || k === 'cardKeys')) { localStorage.setItem('studio-lang', 'it'); return 'it'; }
    } catch (e) { /* niente localStorage */ }
    for (const l of (navigator.languages || [navigator.language || ''])) {
      const t = String(l).toLowerCase();
      const code = /^zh-(tw|hk|mo|hant)/.test(t) ? 'zht' : t.startsWith('zh') ? 'zhs' : t.slice(0, 2);
      if (I18N[code]) return code;
    }
    return I18N.en ? 'en' : 'it';
  })();
  const CC_TEXTS = (LANG !== 'it' && EXTRA_LANGS[LANG] && EXTRA_LANGS[LANG].cc) || {};
  document.documentElement.lang = LANG === 'zhs' ? 'zh-Hans' : LANG === 'zht' ? 'zh-Hant' : LANG;
  window.__studioLanguages = () => LANGUAGES.map(([code, name]) => ({ code, name, ready: !!I18N[code], current: code === LANG }));
  window.__studioSetLang = code => { if (!I18N[code]) return false; try { localStorage.setItem('studio-lang', code); } catch (e) { return false; } location.reload(); return true; };
  // Chiavi e testi italiani, per preparare il file di una nuova lingua (vedi studio/lang/LEGGIMI.md).
  window.__studioI18nTemplate = () => JSON.parse(JSON.stringify(I18N.it));
  const tx = k => { const d = I18N[LANG] || I18N.it; return k in d ? d[k] : (k in I18N.it ? I18N.it[k] : k); };
  // Nomi delle cornici di Card Conjurer in italiano ("Red Power/Toughness" -> "Forza/Costituzione rossa").
  const FRAME_COL = { White: 'bianca', Blue: 'blu', Black: 'nera', Red: 'rossa', Green: 'verde', Multicolored: 'multicolore', Artifact: 'artefatto', Land: 'terra', Colorless: 'incolore', Gold: 'oro', Vehicle: 'veicolo', Eldrazi: 'Eldrazi' };
  if (CC_TEXTS.frameColors) Object.assign(FRAME_COL, CC_TEXTS.frameColors);
  const frameNameIt = n => {
    n = String(n || '');
    if (typeof CC_TEXTS.frameName === 'function') return CC_TEXTS.frameName(n) || n;
    if (/^Legend Crown Border Cover$/i.test(n)) return tx('ui.bordo_della_corona');
    const pats = [[/^(\w+) Frame$/, tx('ui.cornice')], [/^(\w+) Power\/Toughness$/, tx('ui.forza_costituzione')], [/^(\w+) Legend Crown$/, tx('ui.corona_leggendaria')],
      [/^(\w+) Inner Crown$/, tx('ui.corona_interna')], [/^(\w+) Title$/, tx('ui.barra_del_titolo')]];
    for (const [re, it] of pats) { const m = n.match(re); if (m && FRAME_COL[m[1]]) return it + ' ' + FRAME_COL[m[1]]; }
    return n;
  };
  const chevron = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ------------------------------------------------------------------
     Finestre di dialogo (sostituiscono alert / confirm / prompt)
     ------------------------------------------------------------------ */
  let queue = Promise.resolve();
  function dialog({ title = '', message = '', input = null, ok = 'OK', cancel = null, danger = false }) {
    const show = () => new Promise(resolve => {
      const back = make('div', 'st-backdrop');
      const box = make('div', 'st-dialog');
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      if (title) box.append(make('h2', 'st-dialog-title', title));
      if (message) {
        const p = make('p', 'st-dialog-text');
        p.textContent = message;
        box.append(p);
      }
      let field = null;
      if (input !== null) {
        field = make('input', 'st-field');
        field.type = 'text';
        field.value = input;
        box.append(field);
      }
      const row = make('div', 'st-dialog-actions');
      const close = value => {
        document.removeEventListener('keydown', onKey, true);
        back.remove();
        if (lastFocus && lastFocus.focus) lastFocus.focus();
        resolve(value);
      };
      if (cancel) {
        const b = make('button', 'st-btn', cancel);
        b.type = 'button';
        b.onclick = () => close(input !== null ? null : false);
        row.append(b);
      }
      const okBtn = make('button', 'st-btn ' + (danger ? 'st-btn-danger' : 'st-btn-primary'), ok);
      okBtn.type = 'button';
      okBtn.onclick = () => close(input !== null ? field.value : true);
      row.append(okBtn);
      box.append(row);
      back.append(box);
      const onKey = e => {
        if (e.key === 'Escape') { e.preventDefault(); close(input !== null ? null : (cancel ? false : true)); }
        else if (e.key === 'Enter' && !(e.target && e.target.tagName === 'BUTTON')) { e.preventDefault(); okBtn.click(); }
        else if (e.key === 'Tab') {
          const f = [...box.querySelectorAll('button, input')];
          const i = f.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
        }
      };
      const lastFocus = document.activeElement;
      document.addEventListener('keydown', onKey, true);
      document.body.append(back);
      (field || (danger && cancel ? box.querySelector('.st-btn') : okBtn)).focus();
      if (field) field.select();
    });
    const result = queue.then(show);
    queue = result.catch(() => {});
    return result;
  }
  window.studioDialog = dialog;
  window.alert = message => { dialog({ message: String(message) }); };
  // Nessuna chiamata rimasta usa confirm/prompt: le funzioni che li usavano sono riscritte sotto.
  window.confirm = () => false;
  window.prompt = () => null;

  /* Libreria delle carte salvate (IndexedDB "studio-library", niente limite di 5 MB):
     - cards: { key (nome), data (JSON della carta), thumb (miniatura JPEG), setId, updated }
     - sets:  { id, name, code, year, symbol (immagine), created }
     Le carte salvate prima nella memoria di Card Conjurer (localStorage, cardKeys) vengono copiate qui una volta,
     senza cancellarle. I file di backup .cardconjurer ([{key, data}]) restano gli stessi. */
  const LIB = (() => {
    let dbp = null;
    const db = () => dbp || (dbp = new Promise((ok, ko) => {
      // Versione 2: aggiunti i mazzi (decks: { id, name, created, updated, entries: [{ id, zone, qty, src, key|name, … }] }).
      // Versione 3: kv ({ k, v }), per ora l'elenco e le opzioni della Stampa.
      const r = indexedDB.open('studio-library', 3);
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('cards')) d.createObjectStore('cards', { keyPath: 'key' });
        if (!d.objectStoreNames.contains('sets')) d.createObjectStore('sets', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('decks')) d.createObjectStore('decks', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv', { keyPath: 'k' });
      };
      r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
      r.onerror = () => ko(r.error);
    }));
    const run = async (store, mode, fn) => {
      const d = await db();
      return new Promise((ok, ko) => {
        const t = d.transaction(store, mode);
        const res = fn(t.objectStore(store));
        t.oncomplete = () => ok(res && 'result' in res ? res.result : res);
        t.onerror = () => ko(t.error);
        t.onabort = () => ko(t.error);
      });
    };
    const all = store => run(store, 'readonly', s => s.getAll());
    const get = (store, key) => run(store, 'readonly', s => s.get(key));
    const put = (store, value) => run(store, 'readwrite', s => s.put(value));
    const del = (store, key) => run(store, 'readwrite', s => s.delete(key));
    // Miniatura dalla carta disegnata (larga 300 px).
    // Se non riesce, il motivo resta in thumb.lastError (es. "tainted": un'immagine da un sito che non ne
    // permette la lettura blocca la foto della carta).
    const thumb = () => {
      thumb.lastError = null;
      try {
        const src = window.cardCanvas;
        if (!src || !src.width) { thumb.lastError = 'nocanvas'; return null; }
        const w = 300, h = Math.round(300 * src.height / src.width);
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(src, 0, 0, w, h);
        return c.toDataURL('image/jpeg', 0.82);
      } catch (e) { thumb.lastError = e && e.name === 'SecurityError' ? 'tainted' : 'other'; console.warn('Studio: miniatura non creata', e); return null; }
    };
    let migrated = null;
    const migrate = () => migrated || (migrated = (async () => {
      const keys = JSON.parse(localStorage.getItem('cardKeys') || '[]');
      const have = new Set((await all('cards')).map(c => c.key));
      for (const key of keys) {
        if (have.has(key)) continue;
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        try { await put('cards', { key, data: raw, thumb: null, setId: null, updated: Date.now() }); } catch (e) { /* carta rovinata: resta dov'era */ }
      }
    })());
    return { db, all, get, put, del, thumb, migrate };
  })();
  window.__studioLibrary = LIB;

  /* Salvataggio con nome (prima: prompt + confirm di sistema): ora nella libreria, con la miniatura */
  window.saveCard = async function (saveFromFile) {
    await LIB.migrate().catch(() => {});
    const cardKeys = (await LIB.all('cards').catch(() => [])).map(c => c.key);
    let cardKey = saveFromFile ? saveFromFile.key : getCardName();
    if (!saveFromFile) {
      cardKey = await dialog({ title: tx('ui.salva_carta'), message: tx('ui.con_quale_nome_vuoi_salvarla'), input: cardKey || '', ok: tx('ui.salva'), cancel: tx('ui.annulla') });
      if (!cardKey || !cardKey.trim()) return null;
    }
    cardKey = cardKey.trim();
    if (cardKeys.includes(cardKey)) {
      const overwrite = await dialog({
        title: tx('ui.nome_gia_usato'),
        message: tx('save.existsMsg').replace('{name}', cardKey),
        ok: tx('ui.sovrascrivi'), cancel: tx('ui.tieni_entrambe'),
      });
      if (!overwrite) {
        const base = cardKey;
        let n = 1;
        while (cardKeys.includes(cardKey)) cardKey = base + ' (' + n++ + ')';
      }
    }
    let cardToSave;
    if (saveFromFile) {
      cardToSave = saveFromFile.data;
    } else {
      cardToSave = JSON.parse(JSON.stringify(card));
      cardToSave.frames.forEach(frame => {
        delete frame.image;
        frame.masks.forEach(mask => delete mask.image);
      });
    }
    try {
      const prev = await LIB.get('cards', cardKey).catch(() => null);
      await LIB.put('cards', {
        key: cardKey, data: JSON.stringify(cardToSave),
        thumb: saveFromFile ? (prev?.thumb || null) : LIB.thumb(),
        thumbBack: saveFromFile ? (prev?.thumbBack || null) : null, // miniatura del retro (bifronti): la rifà la Stampa
        setId: prev?.setId ?? (saveFromFile?.setId ?? window.__studioLibrarySet ?? null),
        updated: Date.now(),
      });
      document.dispatchEvent(new Event('studio-library-changed'));
      if (!saveFromFile?.quiet) notify(tx('save.savedAs').replace('{name}', cardKey), 3);
      return cardKey;
    } catch (error) {
      dialog({
        title: tx('ui.spazio_esaurito'),
        message: tx('ui.lo_spazio_per_i_salvataggi'),
      });
    }
  };

  /* Eliminazione di una carta (prima: nessuna conferma) */
  const originalDeleteCard = window.deleteCard;
  window.deleteCard = async function () {
    const key = document.querySelector('#load-card-options').value;
    if (!key || key === 'None selected') return;
    const yes = await dialog({ title: tx('ui.eliminare_la_carta'), message: tx('save.deleteMsg').replace('{name}', key), ok: tx('ui.elimina'), cancel: tx('ui.annulla'), danger: true });
    if (yes) originalDeleteCard();
  };

  /* Eliminazione di tutte le carte (prima: confirm di sistema) */
  window.deleteSavedCards = async function () {
    const keys = JSON.parse(localStorage.getItem('cardKeys')) || [];
    const yes = await dialog({
      title: tx('ui.eliminare_tutte_le_carte'),
      message: tx('save.deleteAllMsg').replace('{n}', keys.length),
      ok: tx('ui.elimina_tutto'), cancel: tx('ui.annulla'), danger: true,
    });
    if (!yes) return;
    keys.forEach(key => localStorage.removeItem(key));
    localStorage.setItem('cardKeys', JSON.stringify([]));
    loadAvailableCards([]);
  };

  /* Caricamento di più immagini (prima: confirm di sistema oltre 9 file) */
  window.uploadFiles = async function (filesRaw, destination, otherParams = '') {
    const files = [...filesRaw];
    if (files.length > 9) {
      const go = await dialog({ title: tx('ui.tante_immagini'), message: tx('upload.manyMsg').replace('{n}', files.length), ok: tx('ui.carica'), cancel: tx('ui.annulla') });
      if (!go) return;
    }
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        let params = otherParams || '';
        if (params.includes('filename')) params = 'filename=' + file.name;
        destination(reader.result, params);
      };
      reader.onerror = () => destination('/img/blank.png', otherParams);
      reader.readAsDataURL(file);
    });
  };

  /* ------------------------------------------------------------------
     Popover condiviso (menu a tendina e colori)
     ------------------------------------------------------------------ */
  let openPop = null;
  function closePop() {
    if (!openPop) return;
    openPop.el.remove();
    openPop.anchor.setAttribute('aria-expanded', 'false');
    document.removeEventListener('mousedown', onOutside, true);
    window.removeEventListener('resize', closePop);
    document.removeEventListener('scroll', onScroll, true);
    document.removeEventListener('keydown', onEscape, true);
    openPop = null;
  }
  function onOutside(e) {
    if (openPop && !openPop.el.contains(e.target) && !openPop.anchor.contains(e.target)) closePop();
  }
  // Esc chiude il menu e rimette il fuoco sul pulsante che l'ha aperto.
  function onEscape(e) {
    if (e.key !== 'Escape' || !openPop) return;
    const anchor = openPop.anchor;
    e.preventDefault();
    closePop();
    if (anchor.isConnected) anchor.focus();
  }
  function onScroll(e) {
    if (openPop && !openPop.el.contains(e.target)) closePop();
  }
  function placePop(pop, anchor, minWidth) {
    document.body.append(pop);
    const r = anchor.getBoundingClientRect();
    pop.style.minWidth = Math.max(minWidth || 0, r.width) + 'px';
    const h = pop.offsetHeight;
    const below = window.innerHeight - r.bottom - 8;
    const top = (h > below && r.top > below) ? Math.max(8, r.top - h - 4) : r.bottom + 4;
    pop.style.top = top + 'px';
    pop.style.left = Math.min(r.left, window.innerWidth - pop.offsetWidth - 8) + 'px';
  }
  function showPop(pop, anchor, minWidth) {
    closePop();
    placePop(pop, anchor, minWidth);
    anchor.setAttribute('aria-expanded', 'true');
    openPop = { el: pop, anchor };
    document.addEventListener('mousedown', onOutside, true);
    window.addEventListener('resize', closePop);
    document.addEventListener('scroll', onScroll, true);
    document.addEventListener('keydown', onEscape, true);
  }

  /* ------------------------------------------------------------------
     Menu a tendina
     ------------------------------------------------------------------ */
  const valueDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  const indexDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'selectedIndex');

  function enhanceSelect(sel) {
    if (sel.dataset.studio || sel.multiple) return;
    sel.dataset.studio = '1';
    const btn = make('button', 'st-select');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');
    const label = make('span', 'st-select-label');
    btn.append(label);
    btn.insertAdjacentHTML('beforeend', chevron);
    sel.classList.add('st-hidden-native');
    sel.tabIndex = -1;
    sel.after(btn);

    const sync = () => {
      const o = sel.options[indexDesc.get.call(sel)];
      label.textContent = o ? o.textContent.trim() : '';
      label.classList.toggle('st-placeholder', !o || o.disabled);
      btn.disabled = sel.disabled;
    };
    Object.defineProperty(sel, 'value', { configurable: true, get() { return valueDesc.get.call(this); }, set(v) { valueDesc.set.call(this, v); sync(); } });
    Object.defineProperty(sel, 'selectedIndex', { configurable: true, get() { return indexDesc.get.call(this); }, set(v) { indexDesc.set.call(this, v); sync(); } });
    new MutationObserver(sync).observe(sel, { childList: true, subtree: true, attributes: true, characterData: true });
    sel.addEventListener('change', sync);
    sync();

    const choose = i => {
      indexDesc.set.call(sel, i);
      sync();
      closePop();
      btn.focus();
      fire(sel, 'input', 'change');
    };

    const open = () => {
      if (openPop && openPop.anchor === btn) { closePop(); return; }
      const pop = make('div', 'st-pop st-menu');
      const list = make('div', 'st-menu-list');
      list.setAttribute('role', 'listbox');
      const opts = [...sel.options];
      let search = null;
      if (opts.filter(o => !o.hidden).length > 12) {
        search = make('input', 'st-field st-menu-search');
        search.type = 'text';
        search.placeholder = tx('ui.cerca');
        pop.append(search);
      }
      pop.append(list);
      let items = [];
      const render = (q = '') => {
        list.textContent = '';
        items = [];
        const needle = q.trim().toLowerCase();
        opts.forEach((o, i) => {
          const text = o.textContent.trim();
          if (o.hidden) return; // voci nascoste (per esempio gruppi di cornici non adatti al tipo di carta)
          if (o.disabled && !o.hasAttribute('value')) {
            if (!needle) list.append(make('div', 'st-menu-group', text));
            return;
          }
          if (needle && !text.toLowerCase().includes(needle)) return;
          const it = make('div', 'st-menu-item', text);
          it.setAttribute('role', 'option');
          if (i === indexDesc.get.call(sel)) { it.classList.add('st-current'); it.setAttribute('aria-selected', 'true'); }
          if (o.disabled) it.classList.add('st-disabled');
          else it.onclick = () => choose(i);
          it.dataset.i = i;
          list.append(it);
          items.push(it);
        });
        if (!items.length) list.append(make('div', 'st-menu-empty', tx('ui.nessun_risultato')));
      };
      render();
      let active = Math.max(0, items.findIndex(it => it.classList.contains('st-current')));
      const highlight = n => {
        items.forEach(it => it.classList.remove('st-active'));
        if (!items.length) return;
        active = (n + items.length) % items.length;
        items[active].classList.add('st-active');
        items[active].scrollIntoView({ block: 'nearest' });
      };
      pop.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); highlight(active + 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); highlight(active - 1); }
        else if (e.key === 'Enter') { e.preventDefault(); if (items[active] && !items[active].classList.contains('st-disabled')) choose(+items[active].dataset.i); }
        else if (e.key === 'Escape') { e.preventDefault(); closePop(); btn.focus(); }
      });
      if (search) search.addEventListener('input', () => { render(search.value); highlight(0); });
      pop.tabIndex = -1;
      showPop(pop, btn, 200);
      highlight(active);
      (search || pop).focus();
    };
    btn.addEventListener('click', open);
    btn.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); open(); }
    });
  }

  /* ------------------------------------------------------------------
     Selettore colore
     ------------------------------------------------------------------ */
  const SWATCHES = [
    '#000000', '#3a3a3a', '#7a7a7a', '#bdbdbd', '#ffffff',
    '#f8f6d8', '#c1d7e9', '#bab1ab', '#e49977', '#a3c095',   // i cinque colori di mana
    '#e3d5a6', '#c9a227', '#8c5a2b', '#5b2a86', '#1f4e79',
    '#b3342b', '#e07b39', '#2e7d4f', '#2a9d8f', '#d94f8a',
  ];
  function enhanceColor(inp) {
    if (inp.dataset.studio) return;
    inp.dataset.studio = '1';
    const btn = make('button', 'st-color');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    const chip = make('span', 'st-color-chip');
    const code = make('span', 'st-color-code');
    btn.append(chip, code);
    inp.classList.add('st-hidden-native');
    inp.tabIndex = -1;
    inp.after(btn);
    const sync = () => { chip.style.background = inp.value; code.textContent = inp.value.toUpperCase(); };
    sync();
    const apply = hex => {
      inp.value = hex;
      sync();
      fire(inp, 'input', 'change');
    };
    btn.addEventListener('click', () => {
      if (openPop && openPop.anchor === btn) { closePop(); return; }
      const pop = make('div', 'st-pop st-palette');
      const grid = make('div', 'st-swatches');
      SWATCHES.forEach(hex => {
        const s = make('button', 'st-swatch');
        s.type = 'button';
        s.style.background = hex;
        s.title = hex.toUpperCase();
        s.setAttribute('aria-label', hex.toUpperCase());
        if (hex.toLowerCase() === inp.value.toLowerCase()) s.classList.add('st-current');
        s.onclick = () => { apply(hex); closePop(); btn.focus(); };
        grid.append(s);
      });
      const row = make('div', 'st-hex-row');
      const hexField = make('input', 'st-field');
      hexField.type = 'text';
      hexField.value = inp.value.toUpperCase();
      hexField.setAttribute('aria-label', tx('ui.codice_colore'));
      const okBtn = make('button', 'st-btn st-btn-primary', tx('ui.usa'));
      okBtn.type = 'button';
      const useHex = () => {
        let v = hexField.value.trim();
        if (!v.startsWith('#')) v = '#' + v;
        if (/^#[0-9a-f]{3}$/i.test(v)) v = '#' + [...v.slice(1)].map(c => c + c).join('');
        if (!/^#[0-9a-f]{6}$/i.test(v)) { hexField.classList.add('st-invalid'); return; }
        apply(v.toLowerCase());
        closePop();
        btn.focus();
      };
      okBtn.onclick = useHex;
      hexField.addEventListener('keydown', e => {
        hexField.classList.remove('st-invalid');
        if (e.key === 'Enter') { e.preventDefault(); useHex(); }
        if (e.key === 'Escape') { e.preventDefault(); closePop(); btn.focus(); }
      });
      row.append(hexField, okBtn);
      pop.append(grid, row);
      showPop(pop, btn, 236);
      hexField.focus();
      hexField.select();
    });
  }

  /* ------------------------------------------------------------------
     Caricamento file: trascina, incolla o scegli da una cartella
     ------------------------------------------------------------------ */
  const acceptOf = inp => (inp.getAttribute('accept') || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const accepts = (inp, name) => {
    const list = acceptOf(inp);
    return !list.length || list.some(ext => name.toLowerCase().endsWith(ext));
  };
  function deliver(inp, files) {
    const ok = [...files].filter(f => accepts(inp, f.name || 'image.png'));
    if (!ok.length) { notify(tx('ui.formato_non_supportato'), 3); return; }
    const dt = new DataTransfer();
    (inp.multiple ? ok : ok.slice(0, 1)).forEach(f => dt.items.add(f));
    inp.files = dt.files;
    fire(inp, 'input', 'change');
  }

  /* Cartella delle immagini: local_art del server oppure una cartella scelta da Gian.
     Con Chrome, Edge e Arc la cartella scelta viene ricordata (File System Access API, handle salvato in IndexedDB).
     Con Safari e Firefox si sceglie la cartella a ogni sessione (input webkitdirectory). */
  const folderStore = {
    db: () => new Promise((resolve, reject) => {
      const r = indexedDB.open('studio', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    }),
    async raw(key) { try { const db = await this.db(); return await new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(key); q.onsuccess = () => res(q.result); q.onerror = () => res(undefined); }); } catch (e) { return undefined; } },
    // Una cartella per tipo di immagine ('folder-art', 'folder-symbol'...). Se un tipo non ne ha ancora una
    // vale la vecchia cartella unica 'folder'; 'local' vuol dire che per quel tipo Gian ha scelto local_art.
    async get(kind) { const v = await this.raw('folder-' + kind); if (v === 'local') return null; return v || (await this.raw('folder')) || null; },
    async set(kind, v) { try { const db = await this.db(); db.transaction('kv', 'readwrite').objectStore('kv').put(v, 'folder-' + kind); } catch (e) { /* niente memoria: pazienza */ } },
    async clear(kind) { return this.set(kind, 'local'); },
  };
  // Il tipo di immagine dipende da dove sta il campo: ogni tipo ricorda la sua cartella.
  const FOLDER_KINDS = { art: 'art', setSymbol: 'symbol', watermark: 'watermark', frame: 'frame' };
  const folderKind = inp => {
    if (inp.closest('.frame-element-editor')) return 'frame';
    const secEl = inp.closest('[id^="creator-menu-"]');
    return (secEl && FOLDER_KINDS[secEl.id.replace('creator-menu-', '')]) || 'other';
  };
  const canPickFolder = 'showDirectoryPicker' in window;
  const sessionFolders = {}; // tipo -> { name, files: File[] } per i browser senza showDirectoryPicker

  async function localArtFiles(inp) {
    const res = await fetch('/local_art/', { cache: 'no-store' });
    if (!res.ok) return [];
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
    return [...doc.querySelectorAll('a[href]')]
      .map(a => decodeURIComponent(a.getAttribute('href')))
      .filter(h => !h.endsWith('/') && !h.startsWith('.') && !h.startsWith('?') && accepts(inp, h))
      .map(name => ({ name, url: '/local_art/' + encodeURIComponent(name), file: async () => { const b = await (await fetch('/local_art/' + encodeURIComponent(name))).blob(); return new File([b], name, { type: b.type }); } }));
  }
  async function handleFiles(handle, inp, ask) {
    let perm = await handle.queryPermission({ mode: 'read' });
    if (perm !== 'granted' && ask) perm = await handle.requestPermission({ mode: 'read' });
    if (perm !== 'granted') return null;
    const out = [];
    for await (const entry of handle.values()) {
      if (entry.kind !== 'file' || entry.name.startsWith('.') || !accepts(inp, entry.name)) continue;
      const f = await entry.getFile();
      out.push({ name: f.name, url: URL.createObjectURL(f), file: async () => f });
    }
    return out.sort((a, b) => a.name.localeCompare(b.name, 'it', { numeric: true }));
  }
  const sessionFiles = (inp, sessionFolder) => sessionFolder.files.filter(f => accepts(inp, f.name)).sort((a, b) => a.name.localeCompare(b.name, 'it', { numeric: true }))
    .map(f => ({ name: f.name, url: URL.createObjectURL(f), file: async () => f }));
  const pickFolderFallback = () => new Promise(resolve => {
    const i = make('input');
    i.type = 'file';
    i.webkitdirectory = true;
    i.multiple = true;
    i.onchange = () => {
      const files = [...i.files].filter(f => !f.webkitRelativePath.split('/').slice(1, -1).length); // solo il primo livello
      const name = (i.files[0] && i.files[0].webkitRelativePath.split('/')[0]) || tx('ui.cartella');
      resolve(files.length || i.files.length ? { name, files } : null);
    };
    i.click();
  });

  async function openLibrary(inp) {
    const kind = folderKind(inp);
    const isImage = acceptOf(inp).some(e => /png|jpe?g|svg|bmp/.test(e));
    const back = make('div', 'st-backdrop');
    const box = make('div', 'st-dialog st-library');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.tabIndex = -1;
    // Intestazione: titolo del tipo e × per chiudere.
    const head = make('div', 'st-library-head');
    const title = make('h2', 'st-dialog-title', tx('folder.kind.' + kind));
    title.id = 'st-library-title';
    box.setAttribute('aria-labelledby', title.id);
    const closeBtn = make('button', 'st-icon-btn st-library-close');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', tx('folder.close'));
    head.append(title, closeBtn);
    // Riga della cartella: nome in evidenza, poi i comandi come link di testo.
    const bar = make('div', 'st-library-bar');
    const where = make('span', 'st-library-where');
    const cmds = make('span', 'st-library-cmds');
    const link = key => { const b = make('button', 'st-link', tx(key)); b.type = 'button'; return b; };
    const refresh = link('folder.refresh'), change = link('folder.change'), useLocal = link('folder.useLocal');
    cmds.append(refresh, change, useLocal);
    bar.append(where, cmds);
    const setWhere = (name, note) => { where.replaceChildren(make('strong', 'st-library-folder', name)); where.title = note; };
    const grid = make('div', isImage ? 'st-library-grid' : 'st-library-list');
    // Avviso: compare solo quando una cartella non si apre.
    const tip = make('p', 'st-library-tip st-warn');
    tip.hidden = true;
    box.append(head, bar, tip, grid);
    back.append(box);
    const lastFocus = document.activeElement;
    const urls = [];
    const close = () => { document.removeEventListener('keydown', onKey, true); back.remove(); urls.forEach(u => u.startsWith('blob:') && URL.revokeObjectURL(u)); if (lastFocus) lastFocus.focus(); };
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    document.addEventListener('keydown', onKey, true);
    back.addEventListener('mousedown', e => { if (e.target === back) close(); });
    closeBtn.onclick = close;

    const empty = (text, withChange) => {
      const w = make('div', 'st-library-empty');
      w.append(make('p', null, text));
      if (withChange) { const b = make('button', 'st-btn', tx('folder.change')); b.type = 'button'; b.onclick = () => change.click(); w.append(b); }
      grid.replaceChildren(w);
    };
    const show = (items, emptyText) => {
      grid.textContent = '';
      if (!items || !items.length) { empty(emptyText || tx('folder.noImages'), true); return; }
      items.forEach(it => {
        urls.push(it.url);
        const item = make('button', 'st-library-item');
        item.type = 'button';
        item.title = it.name;
        if (isImage) {
          const img = make('img');
          img.loading = 'lazy';
          img.alt = '';
          img.src = it.url;
          item.append(img);
        }
        item.append(make('span', 'st-library-name', it.name.replace(/\.[a-z0-9]+$/i, '')));
        item.onclick = async () => { const f = await it.file(); close(); deliver(inp, [f]); };
        grid.append(item);
      });
    };
    const fill = async (ask = false) => {
      empty(tx('folder.loading'), false);
      const saved = canPickFolder ? await folderStore.get(kind) : null;
      const sessionFolder = sessionFolders[kind];
      if (saved) {
        setWhere(saved.name, tx('folder.saved'));
        useLocal.hidden = false;
        const items = await handleFiles(saved, inp, ask).catch(() => null);
        if (items === null) {
          const w = make('div', 'st-library-empty');
          const again = make('button', 'st-btn st-btn-primary', tx('folder.allow'));
          again.type = 'button';
          again.onclick = () => fill(true);
          w.append(make('p', null, tx('folder.askAgain')), again);
          grid.replaceChildren(w);
          return;
        }
        show(items);
      } else if (sessionFolder) {
        setWhere(sessionFolder.name, tx('folder.session'));
        useLocal.hidden = false;
        show(sessionFiles(inp, sessionFolder));
      } else {
        setWhere('local_art', tx('folder.local'));
        useLocal.hidden = true;
        show(await localArtFiles(inp).catch(() => []), tx('folder.empty'));
      }
    };
    change.onclick = async () => {
      if (canPickFolder) {
        try {
          const h = await window.showDirectoryPicker({ id: 'studio-' + kind, mode: 'read' });
          await folderStore.set(kind, h);
        } catch (e) {
          if (e && e.name === 'AbortError') return; // annullato: resta la cartella di prima
          tip.textContent = tx('folder.blocked');
          tip.hidden = false;
          return;
        }
        tip.hidden = true;
      } else {
        const picked = await pickFolderFallback();
        if (!picked) return;
        sessionFolders[kind] = picked;
      }
      fill(true);
    };
    useLocal.onclick = async () => { delete sessionFolders[kind]; await folderStore.clear(kind); fill(); };
    refresh.onclick = () => fill(true);
    document.body.append(back);
    box.focus();
    fill(true);
  }

  function enhanceFile(inp) {
    if (inp.dataset.studio) return;
    inp.dataset.studio = '1';
    inp.classList.add('st-hidden-native');
    inp.tabIndex = -1;
    const isImage = acceptOf(inp).some(e => /png|jpe?g|svg|bmp/.test(e));
    const zone = make('div', 'st-drop');
    zone.tabIndex = 0;
    zone.setAttribute('role', 'group');
    zone.setAttribute('aria-label', isImage ? tx('ui.carica_immagine') : tx('ui.carica_file'));
    const title = make('div', 'st-drop-title', isImage ? tx('ui.trascina_qui_un_immagine') : tx('ui.trascina_qui_il_file'));
    const sub = make('div', 'st-drop-sub', isImage ? tx('ui.o_selezionala_e_incolla_con') : tx('ui.esportato_da_download_all'));
    const pick = make('button', 'st-btn st-drop-btn', tx('ui.scegli_dalla_cartella'));
    pick.type = 'button';
    pick.onclick = e => { e.stopPropagation(); openLibrary(inp); };
    zone.append(title, sub, pick);
    inp.after(zone);
    // La drop-area originale non deve ricevere lo stesso file una seconda volta.
    const area = inp.closest('.drop-area');
    if (area) area.classList.add('st-drop-host');
    ['dragenter', 'dragover'].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); e.stopPropagation(); zone.classList.add('st-over'); }));
    ['dragleave', 'dragend'].forEach(t => zone.addEventListener(t, e => { e.stopPropagation(); zone.classList.remove('st-over'); }));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      e.stopPropagation();
      zone.classList.remove('st-over');
      if (e.dataTransfer.files.length) deliver(inp, e.dataTransfer.files);
    });
    zone.addEventListener('click', () => zone.focus());
    zone.addEventListener('paste', e => {
      const files = [...(e.clipboardData && e.clipboardData.files || [])];
      if (files.length) { e.preventDefault(); deliver(inp, files.map((f, i) => f.name ? f : new File([f], 'incollata-' + i + '.png', { type: f.type }))); }
    });
  }

  /* ------------------------------------------------------------------
     Avvio
     ------------------------------------------------------------------ */
  const enhanceAll = root => {
    root.querySelectorAll('select').forEach(enhanceSelect);
    root.querySelectorAll('input[type=color]').forEach(enhanceColor);
    root.querySelectorAll('input[type=file]').forEach(enhanceFile);
  };
  enhanceAll(document);
  new MutationObserver(muts => muts.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) enhanceAll(n.matches && n.matches('select, input') ? n.parentNode : n); })))
    .observe(document.body, { childList: true, subtree: true });

  /* ------------------------------------------------------------------
     Interfaccia semplificata: 4 schede in italiano, testi brevi,
     opzioni avanzate chiuse, barra delle azioni sempre visibile.
     Sposta e rinomina gli elementi originali senza toccarne il codice.
     ------------------------------------------------------------------ */
  function simplify() {
    const $ = s => document.querySelector(s);
    const menu = $('.creator-menu');
    const sections = $('#creator-menu-sections');
    const tabs = $('#creator-menu-tabs');
    if (!menu || !sections || !tabs || menu.dataset.studioSimple) return;
    menu.dataset.studioSimple = '1';
    const sec = id => $('#creator-menu-' + id);
    const block = sel => { const n = $(sel); return n && n.closest('.readable-background'); };
    const norm = t => t.replace(/\s+/g, ' ').trim();
    const HIDE = null;

    /* --- Testi: [inizio del testo originale, testo nuovo (null = nascondi), suggerimento opzionale] --- */
    const texts = [
      ['Select a Frame Group and a Frame Pack', 'Scegli le cornici, oppure cerca', 'Con "Carica versione cornice" si impostano anche la posizione dei testi e la misura dell\'illustrazione. Con "Automatico" attivo succede da solo.'],
      ['Automatically load Frame Version', 'Carica la versione della cornice in automatico'],
      ['Select a Frame Image and a Mask', 'Scegli una cornice e aggiungila alla carta', 'Doppio clic su una cornice per aggiungerla subito. Maschere e aggiunta solo in una parte della carta sono in Altre opzioni, in fondo.'],
      ['More options', 'Altre posizioni'],
      ['You can now double click frames', HIDE],
      ['Drag to reorder frame images', 'Livelli della carta', 'Trascina un livello per cambiarne l\'ordine. Cliccalo per modificare opacità, posizione, dimensione e colore.'],
      ['You may also click to edit opacity', HIDE],
      ['Upload custom frame images', 'Carica una cornice tua'],
      ['Drag and drop masks to add', 'Aggiungi maschere'],
      ['Drag and drop', HIDE],
      ['Rounded Corners (When Downloaded)', 'Angoli arrotondati nel file scaricato'],
      ['Show guidelines for text, art', 'Mostra le guide di testi, illustrazione e simboli'],
      ['Highlight transparencies in card', 'Evidenzia le parti trasparenti'],
      ['Automatically update frame', 'Aggiorna la cornice in automatico'],
      ['Select a text area to edit', 'Quale testo vuoi modificare?'],
      ['Enter card text', 'Contenuto', 'Usa la barra qui sotto per inserire simboli e formattazione nel punto del cursore. Per corsivo e grassetto seleziona prima le parole.'],
      ['Edit the placement and size', 'Posizione e dimensione del riquadro selezionato'],
      ['Adjust font size', 'Dimensione del carattere'],
      ['Text Code / Mana Symbol Code', 'Tutti i codici (clic per inserire)'],
      ['Add a textbox to your card', 'Aggiungi un riquadro di testo'],
      ['Choose/upload your art', 'Carica l\'illustrazione'],
      ['Or enter a card name', 'Oppure usa l\'illustrazione di una carta esistente'],
      ['Select a specific card art to load', 'Quale versione'],
      ['And credit the artist', 'Artista'],
      ['Position/scale your art', 'Posizione, scala e rotazione (X, Y, scala, rotazione)'],
      ['Make the art grayscale', 'Bianco e nero'],
      ['Clears the art, making it blank', HIDE],
      ['Choose/upload your set symbol', 'Carica il simbolo dell\'espansione'],
      ['Or enter a set code/rarity', 'Oppure scrivi codice dell\'espansione e rarità'],
      ['Load set symbols from', 'Da dove caricare i simboli'],
      ['How to find set codes', 'Dove trovo il codice dell\'espansione?'],
      ['Set codes are the two-three character', 'È la sigla di 2 o 3 lettere dell\'espansione. Sulle carte uscite dal 2015 in poi è stampata in basso a sinistra.'],
      ['For older sets, the code may be different', 'Per le espansioni più vecchie, cerca il codice qui:'],
      ['Position/scale your Set Symbol', 'Posizione e scala (X, Y, scala)'],
      ['Clears the Set Symbol, making it blank', HIDE],
      ['Lock the set symbol code', 'Ricorda codice o URL anche dopo aver ricaricato'],
      ['Lock the set symbol URL', HIDE],
      ['Choose/upload your watermark', 'Carica la filigrana'],
      ['Select lore-based watermarks', 'Filigrane delle fazioni'],
      ['Select watermark colors (left, right)', 'Colori (sinistra, destra)'],
      ['Or choose them manually (left, right)', 'Colori personalizzati (sinistra, destra)'],
      ['And enter an opacity', 'Opacità (%)'],
      ['Position/scale your watermark', 'Posizione e scala (X, Y, scala)'],
      ['Clears the watermark, making it blank', HIDE],
      ['Enter the card number, rarity, set code', HIDE],
      ['Enable importing collector information', HIDE],
      ['Collector info style', HIDE],
      ['Show collector info', HIDE],
      ['Serial Number (leave both blank to hide)', 'Numero di serie (lascia vuoto per nasconderlo)'],
      ['Placement (X, Y, Scale)', 'Posizione (X, Y, scala)'],
      ['Toggle between star (seen on foils)', HIDE],
      ['Save current collector info as default', HIDE],
      ['Clear your saved default collector info', HIDE],
      ['Import a real card by name', 'Importa una carta esistente'],
      ['Select a specific card to import', 'Quale stampa'],
      ['Select a language for card imports', 'Lingua (non sempre disponibile)'],
      ['Save your current card', HIDE],
      ['Load a saved card', 'Carte salvate'],
      ['Delete selected card', HIDE],
      ['Download all saved cards', 'Backup di tutte le carte salvate'],
      ['Upload previously downloaded file', 'Ripristina un backup'],
      ['Delete ALL saved cards', HIDE],
      ['How are my cards saved?', 'Dove vengono salvate le carte?'],
      ['Cards are saved on your computer', 'Nella memoria di questo browser, che ha un limite di circa 5 MB. Le immagini caricate dal computer occupano molto spazio, quelle da URL quasi nulla. Se lo spazio finisce: scarica il backup, elimina tutto e ripristina il backup quando ti serve.'],
      ['Unfortunately, this means', HIDE],
      ['Your localstorage runs out', HIDE],
      ['And if you do run out of space', HIDE],
      ['Here is a tutorial that covers', 'Video tutorial (in inglese) sulle basi:'],
      ['Click here to download as JPEG', 'Scarica in JPEG'],
      ['Click here for an alternative download', 'Download alternativo (se quello normale non funziona)'],
      ['Frame Image Editor', 'Modifica livello'],
      ['Textbox Editor', 'Modifica riquadro di testo'],
      ['Opacity', 'Opacità'], ['Width', 'Larghezza'], ['Height', 'Altezza'], ['Erase', 'Cancella'],
      ['Blending Mode', 'Fusione'], ['HSL Adjustments', 'Colore'],
      ['Select and remove masks', 'Maschere'],
    ];
    // Altre lingue: testi e suggerimenti da studio/lang/<codice>.js (chiave = inizio del testo originale).
    if (CC_TEXTS.texts) texts.forEach(row => { const t = CC_TEXTS.texts[row[0]]; if (!t) return; if (row[1] !== null && t[0] != null) row[1] = t[0]; if (t[1] != null) row[2] = t[1]; });
    const exact = {
      // pulsanti
      'Load Frame Version': 'Carica versione cornice', 'Add Frame to Card': 'Aggiungi alla carta',
      'Add Frame to Card (Right Half)': 'Metà destra', 'Add Frame to Card (Left Half)': 'Metà sinistra',
      'Add Frame to Card (Middle Third)': 'Terzo centrale', 'Remove mask': 'Rimuovi maschera',
      'Italic': 'Corsivo', 'Bold': 'Grassetto', 'Edit Bounds': 'Modifica riquadro',
      'Nickname': 'Soprannome', 'Power/Toughness': 'Forza/Costituzione', 'Date Stamp': 'Data',
      'Auto Fit Art': 'Adatta alla cornice', 'Remove Art': 'Rimuovi illustrazione',
      'Reset Set Symbol': 'Ripristina posizione', 'Remove Set Symbol': 'Rimuovi simbolo',
      'Reset Watermark': 'Ripristina posizione', 'Remove Watermark': 'Rimuovi filigrana',
      'Reset Serial Number Placement': 'Ripristina posizione', 'Toggle Star/Dot': 'Alterna stella (foil) / punto',
      'Save as Default': 'Usa queste info come predefinite', 'Clear Saved Defaults': 'Cancella le info predefinite',
      'Save Card': 'Salva carta', 'Delete Card': 'Elimina la carta selezionata',
      'Download All': 'Scarica il backup', 'Delete All': 'Elimina TUTTE le carte salvate',
      // caselle di spunta
      'Auto load': 'Automatico', 'Rounded Corners': 'Angoli arrotondati', 'Guidelines': 'Guide',
      'Transparencies': 'Parti trasparenti', 'Hide reminder text': 'Nascondi il testo di promemoria (tra parentesi)',
      'Autofit when setting art': 'Adatta in automatico', 'Grayscale': 'Bianco e nero',
      'Lock set symbol code': 'Ricorda il codice', 'Lock set symbol URL': 'Ricorda l\'URL',
      'Include all unique prints as options': 'Mostra tutte le stampe', 'Enable imports': 'Importa anche le info in basso',
      'Use new (post-ONE) collector info style': 'Stile nuovo (dopo ONE)',
      'Show collector info (uncheck to hide)': 'Mostra le info in basso',
      'Erase Card': 'Cancella la carta', 'Preserve Alpha': 'Mantieni la trasparenza', 'Color Overlay': 'Sovrapponi un colore',
      // nomi delle aree di testo
      'Title': 'Nome', 'Type': 'Tipo', 'Rules Text': 'Testo', 'Mana Cost': 'Costo di mana', 'Flavor Text': 'Testo di colore',
      'Loyalty': 'Fedeltà', 'Ability 1': 'Abilità 1', 'Ability 2': 'Abilità 2', 'Ability 3': 'Abilità 3', 'Ability 4': 'Abilità 4',
      'Ability 5': 'Abilità 5', 'Ability 6': 'Abilità 6', 'Ability 7': 'Abilità 7', 'Ability 8': 'Abilità 8',
      'Reminder Text': 'Promemoria', 'Reverse PT': 'F/C del retro', 'Flipside Type': 'Tipo altra faccia', 'Flipside Text': 'Costo altra faccia',
      // Aree dei pacchetti speciali (tutti i nomi delle aree di testo di Card Conjurer, 2026-12-08).
      'Reminder': 'Promemoria', 'Mana Cost 2': 'Costo di mana 2', 'Defense': 'Difesa', 'Description': 'Descrizione',
      'Extra Textbox': 'Riquadro aggiuntivo', 'Color Identity': 'Identità di colore', 'Pronouns': 'Pronomi',
      'Subtitle': 'Sottotitolo', 'Supertitle': 'Sopratitolo', 'Module #': 'Numero del modulo', 'wizards': 'Copyright',
      'Title 1': 'Nome', 'Title 2': 'Nome (seconda metà)', 'Type 1': 'Tipo', 'Type 2': 'Tipo (seconda metà)',
      'Rules Text 1': 'Testo', 'Rules Text 2': 'Testo 2', 'Rules Text 3': 'Testo 3', 'Rules Text (noncreature)': 'Testo (non creatura)',
      'Power/Toughness 1': 'Forza/Costituzione', 'Power/Toughness 2': 'Forza/Costituzione 2', 'Power/Toughness 3': 'Forza/Costituzione 3',
      'Level 2': 'Livello 2', 'Level 3': 'Livello 3',
      '1 - Text': 'Livello 1: testo', '2 - Cost': 'Livello 2: costo', '2 - Name': 'Livello 2: nome', '2 - Text': 'Livello 2: testo',
      '3 - Cost': 'Livello 3: costo', '3 - Name': 'Livello 3: nome', '3 - Text': 'Livello 3: testo',
      '4 - Cost': 'Livello 4: costo', '4 - Name': 'Livello 4: nome', '4 - Text': 'Livello 4: testo',
      'Adventure Mana Cost': 'Costo dell\'avventura', 'Adventure Title': 'Nome dell\'avventura', 'Adventure Type': 'Tipo dell\'avventura',
      'Mutate Cost': 'Costo di mutazione', 'Prototype Mana Cost': 'Costo del prototipo', 'Prototype P/T': 'F/C del prototipo', 'Prototype Rules': 'Testo del prototipo',
      'Left Mod Value': 'Mano (valore)', 'Left Mod Desc.': 'Mano (descrizione)', 'Right Mod Value': 'Vita (valore)', 'Right Mod Desc.': 'Vita (descrizione)',
      'Middle Stat': 'Statistica centrale', 'Middle Stat Title': 'Nome statistica centrale', 'Right Stat': 'Statistica a destra', 'Right Stat Title': 'Nome statistica a destra',
      'D&D': 'D&D',
      'Mana Cost (Omen)': 'Costo del presagio', 'Title (Omen)': 'Nome del presagio', 'Type (Omen)': 'Tipo del presagio', 'Rules Text (Omen)': 'Testo del presagio',
      'Mana Cost (Prepare Spell)': 'Costo della magia Prepare', 'Title (Prepare Spell)': 'Nome della magia Prepare', 'Type (Prepare Spell)': 'Tipo della magia Prepare', 'Rules Text (Prepare Spell)': 'Testo della magia Prepare',
      'Mana Cost (Left)': 'Costo di mana a sinistra', 'Title (Left)': 'Nome a sinistra', 'Rules Text (Left)': 'Testo a sinistra',
      'Mana Cost (Right)': 'Costo di mana a destra', 'Title (Right)': 'Nome a destra', 'Rules Text (Right)': 'Testo a destra', 'Room Rules': 'Promemoria delle porte',
      'Dungeon Room 1': 'Stanza 1', 'Dungeon Room 2': 'Stanza 2', 'Dungeon Room 3': 'Stanza 3', 'Dungeon Room 4': 'Stanza 4', 'Dungeon Room 5': 'Stanza 5',
      'Dungeon Room 6': 'Stanza 6', 'Dungeon Room 7': 'Stanza 7', 'Dungeon Room 8': 'Stanza 8', 'Dungeon Room 9': 'Stanza 9',
    };
    // Stanze del Dungeon: anche oltre la nona (le stanze si aggiungono dall'elenco "Stanze").
    for (let n = 1; n <= 40; n++) exact['Dungeon Room ' + n] = tx('dungeon.roomN').replace('{n}', n);
    if (CC_TEXTS.exact) Object.assign(exact, CC_TEXTS.exact);
    const placeholders = {
      'Search Frames...': 'Cerca cornici…', 'Via URL': 'Da URL', 'Enter Card Name': 'Nome della carta', 'Artist': 'Artista',
      'Set Code': 'Codice espansione', 'Rarity': 'Rarità', 'Via Set Code': 'Da codice espansione', 'Number': 'Numero',
      'Note': 'Nota', 'Set': 'Espansione', 'Language': 'Lingua',
    };
    if (CC_TEXTS.placeholders) Object.assign(placeholders, CC_TEXTS.placeholders);
    const addHint = (el, hint) => {
      const b = make('button', 'st-help'); // icona disegnata in CSS (--ico-help)
      b.type = 'button';
      b.setAttribute('aria-label', tx('help.label'));
      b.setAttribute('aria-expanded', 'false');
      b.dataset.hint = hint;
      el.append(' ', b);
    };
    // Un solo fumetto per tutti i "?": compare accanto all'icona, sopra il resto, senza spostare il pannello.
    (() => {
      if (document.querySelector('.st-bubble')) return;
      const pop = make('div', 'st-bubble');
      pop.setAttribute('role', 'tooltip');
      pop.hidden = true;
      document.body.append(pop);
      let owner = null, pinned = false;
      const place = b => {
        const r = b.getBoundingClientRect();
        pop.style.left = '0px'; pop.style.top = '0px';
        const pw = pop.offsetWidth, ph = pop.offsetHeight;
        let left = r.left + r.width / 2 - pw / 2;
        left = Math.max(8, Math.min(left, innerWidth - pw - 8));
        let top = r.bottom + 8, below = true;
        if (top + ph > innerHeight - 8) { top = r.top - ph - 8; below = false; }
        pop.style.left = left + 'px'; pop.style.top = top + 'px';
        pop.style.setProperty('--arrow', (r.left + r.width / 2 - left) + 'px');
        pop.classList.toggle('st-bubble-up', !below);
      };
      const show = (b, pin) => {
        if (owner && owner !== b) owner.setAttribute('aria-expanded', 'false');
        owner = b; pinned = pin;
        pop.textContent = b.dataset.hint;
        pop.hidden = false;
        b.setAttribute('aria-expanded', 'true');
        place(b);
      };
      const hide = () => { if (owner) owner.setAttribute('aria-expanded', 'false'); owner = null; pinned = false; pop.hidden = true; };
      document.addEventListener('click', e => {
        const b = e.target.closest && e.target.closest('.st-help[data-hint]');
        if (b) { e.preventDefault(); e.stopPropagation(); if (owner === b && pinned) hide(); else show(b, true); return; }
        if (!pop.contains(e.target)) hide();
      }, true);
      document.addEventListener('mouseover', e => {
        const b = e.target.closest && e.target.closest('.st-help[data-hint]');
        if (b && !pinned) show(b, false);
      });
      document.addEventListener('mouseout', e => {
        const b = e.target.closest && e.target.closest('.st-help[data-hint]');
        if (b && b === owner && !pinned) hide();
      });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && owner) hide(); });
      document.addEventListener('scroll', () => { if (owner) place(owner); }, true);
      window.addEventListener('resize', () => { if (owner) place(owner); });
    })();
    const scope = [menu, $('#frame-element-editor'), $('#textbox-editor')].filter(Boolean);
    scope.forEach(root => root.querySelectorAll('h2, h3, h5').forEach(h => {
      const t = norm(h.textContent);
      const hit = texts.find(([from]) => t.startsWith(from));
      if (!hit) return;
      const [, to, hint] = hit;
      if (to === HIDE) { h.classList.add('st-gone'); return; }
      h.textContent = to;
      if (hint) addHint(h, hint);
    }));
    const relabel = root => root.querySelectorAll('button, label.checkbox-container, h4.text-option').forEach(n => {
      const node = n.tagName === 'LABEL' ? [...n.childNodes].find(c => c.nodeType === 3 && c.textContent.trim()) : n;
      if (!node) return;
      const to = exact[norm(node.textContent)];
      if (to) node.textContent = n.tagName === 'LABEL' ? to + ' ' : to;
    });
    scope.forEach(relabel);
    scope.forEach(root => root.querySelectorAll('[placeholder]').forEach(i => { const to = placeholders[i.placeholder]; if (to) i.placeholder = to; }));
    // Le aree di testo cambiano a ogni cornice: le rinomino quando vengono ricreate.
    const textOptions = $('#text-options');
    if (textOptions) new MutationObserver(() => relabel(textOptions)).observe(textOptions, { childList: true });

    /* --- Opzioni avanzate: chiuse in fondo a ogni sezione --- */
    const more = (id, nodes) => {
      const s = sec(id);
      nodes = nodes.flat().filter(Boolean);
      if (!s || !nodes.length) return;
      const d = make('details', 'st-more');
      d.append(make('summary', null, tx('ui.altre_opzioni')));
      const body = make('div', 'st-more-body');
      nodes.forEach(n => body.append(n));
      d.append(body);
      s.append(d);
    };
    const withLabel = el => { if (!el) return []; const h = el.previousElementSibling; return h && h.tagName === 'H5' ? [h, el] : [el]; };
    const autoLoad = $('#autoLoadFrameVersion');
    const frameExtras = $('#autoFrame') && $('#autoFrame').closest('.readable-background');
    more('frame', [autoLoad && withLabel(autoLoad.closest('label')), block('#rounded-corners'), frameExtras]);
    const bounds = $('#creator-menu-text button[onclick*="textboxEditor"]');
    const fontSize = $('#text-editor-font-size');
    more('text', [withLabel(bounds), withLabel(fontSize), block('#hide-reminder-text'), block('#creator-menu-text button[onclick*="addTextbox"]')]);
    // Altre opzioni del testo: righe ordinate (nome a sinistra, comando a destra).
    (() => {
      const body = $('#creator-menu-text .st-more-body');
      if (!body) return;
      const line = (name, hint, ...ctrls) => {
        const r = make('div', 'st-orow');
        const t = make('div', 'st-orow-text');
        t.append(make('span', 'st-orow-name', name));
        if (hint) t.append(make('span', 'st-orow-hint', hint));
        const c = make('div', 'st-orow-ctrl');
        ctrls.filter(Boolean).forEach(x => c.append(x));
        r.append(t, c);
        return r;
      };
      const rows = [];
      if (bounds) { bounds.textContent = tx('ui.sposta_e_ridimensiona'); bounds.classList.add('st-small-btn'); rows.push(line(tx('ui.riquadro_selezionato'), tx('ui.posizione_e_misure_dell_area'), bounds)); }
      const step = fontSize && (fontSize.closest('.st-stepper') || fontSize);
      if (step) rows.push(line(tx('ui.dimensione_testo'), '0 = automatica', step));
      const hide = $('#hide-reminder-text');
      const hideLab = hide && hide.closest('label');
      if (hideLab) {
        hideLab.firstChild.textContent = '';
        hideLab.classList.add('st-switch-only');
        rows.push(line(tx('ui.nascondi_promemoria'), tx('ui.il_testo_tra_parentesi'), hideLab));
      }
      const adds = [...body.querySelectorAll('button[onclick*="addTextbox"]')];
      const addNames = { Nickname: tx('ui.soprannome'), 'Power/Toughness': tx('ui.forza_cost'), DateStamp: tx('ui.data') };
      adds.forEach(b => { const k = (b.getAttribute('onclick').match(/"([^"]+)"/) || [])[1]; b.textContent = '+ ' + (addNames[k] || b.textContent.trim()); b.classList.add('st-small-btn'); });
      // Soprannome è già tra le aree di testo; F/C e Data non servono.
      adds.forEach(b => b.classList.add('st-gone'));
      body.textContent = '';
      body.classList.add('st-orows');
      rows.forEach(r => body.append(r));
    })();
    more('art', [block('#art-x'), block('#grayscale-art'), block('#show-guidelines-2')]);
    const source = $('#set-symbol-source');
    more('setSymbol', [source && withLabel(source.closest('.input-grid')), block('#setSymbol-x'), block('#lockSetSymbolCode')]);
    const manual = $('#creator-menu-watermark input[type=color]');
    more('watermark', [manual && withLabel(manual.closest('.input-grid')), block('#watermark-x')]);
    more('bottomInfo', ['#enableImportCollectorInfo', '#enableNewCollectorStyle', '#enableCollectorInfo', '#serial-number',
      'button[onclick*="toggleStarDot"]', 'button[onclick*="setDefaultCollector"]'].map(block));
    // Gli altri formati di download sono nel menu accanto a "Scarica immagine" (barra in basso).
    const backup = block('button[onclick*="downloadSavedCards"]');
    const howSaved = [...sec('import').querySelectorAll('.collapsible')].map(c => c.closest('.readable-background'));
    more('import', [backup, howSaved]);
    // Le carte salvate vengono prima dell'importazione (poi finiscono in due pannelli: Le mie carte e Importa).
    const saved = $('#load-card-options') && $('#load-card-options').closest('.readable-background');
    if (saved) sec('import').prepend(saved);
    // Il vecchio blocco "Download your card" è sostituito dalla barra.
    const oldDownload = $('.creator-menu h3.download');
    if (oldDownload) oldDownload.closest('.readable-background').classList.add('st-gone');

    /* --- Suggerimento sulla carta per spostare l'illustrazione --- */
    const artName = $('#art-name');
    if (artName) {
      const tip = make('p', 'st-tip', tx('ui.trascina_sulla_carta_per_spostare'));
      artName.closest('.readable-background').append(tip);
    }

    /* --- Schede: 3 gruppi. Le info in basso stanno in Testo; carte salvate e importazione sono nei pannelli "Le mie carte" e "Importa". --- */
    const groups = [
      { key: 'frame', label: tx('ui.cornice'), parts: [['frame']] },
      { key: 'text', label: tx('ui.testo'), parts: [['text'], ['bottomInfo']] },
      { key: 'images', label: tx('ui.immagini'), parts: [['art', tx('ui.illustrazione')], ['setSymbol', tx('ui.simbolo_dell_espansione')], ['watermark', tx('ui.filigrana')]] },
    ];
    groups.forEach(g => g.parts.forEach(([id, title]) => {
      const s = sec(id);
      if (s && title) s.prepend(make('h2', 'st-sub', title));
    }));
    tabs.replaceChildren();
    tabs.setAttribute('role', 'tablist');
    // Indicatore che scivola sotto la scheda attiva.
    const pill = make('span', 'st-tab-pill');
    pill.setAttribute('aria-hidden', 'true');
    tabs.append(pill);
    let pillTab = null;
    let afterShow = null; // impostato dalle sotto-schede di Immagini
    const movePill = tabEl => {
      pillTab = tabEl;
      pill.style.opacity = tabEl ? '1' : '0';
      if (!tabEl) return;
      pill.style.width = tabEl.offsetWidth + 'px';
      pill.style.height = tabEl.offsetHeight + 'px';
      pill.style.transform = 'translate(' + tabEl.offsetLeft + 'px, ' + tabEl.offsetTop + 'px)';
    };
    // Al primo posizionamento niente animazione; poi segue anche il ridimensionamento del pannello.
    new ResizeObserver(() => { pill.classList.add('st-still'); movePill(pillTab); requestAnimationFrame(() => pill.classList.remove('st-still')); }).observe(tabs);
    const show = (key, tabEl) => {
      [...sections.children].forEach(s => s.classList.add('hidden'));
      const g = groups.find(x => x.key === key);
      if (g) g.parts.forEach(([id]) => sec(id) && sec(id).classList.remove('hidden'));
      else if (sec(key)) sec(key).classList.remove('hidden');
      if (afterShow) afterShow(key);
      [...tabs.children].forEach(t => { t.classList.toggle('selected', t === tabEl); t.setAttribute('aria-selected', String(t === tabEl)); });
      guide.classList.toggle('st-on', key === 'tutorial');
      menu.scrollTop = 0;
      movePill(tabEl);
      if (g) try { localStorage.setItem('studio-tab', key); } catch (e) { /* memoria piena: pazienza */ }
    };
    groups.forEach(g => {
      const t = make('h3', 'selectable readable-background', g.label);
      t.setAttribute('role', 'tab');
      t.tabIndex = 0;
      t.onclick = () => show(g.key, t);
      t.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t.click(); } };
      g.tab = t;
      tabs.append(t);
    });
    const guide = make('button', 'st-guide', tx('ui.guida'));
    guide.type = 'button';
    guide.onclick = () => {
      if (guide.classList.contains('st-on')) { const g = groups.find(x => x.tab.classList.contains('st-last')) || groups[0]; return show(g.key, g.tab); }
      groups.forEach(g => g.tab.classList.toggle('st-last', g.tab.classList.contains('selected')));
      if (typeof loadTutorialVideo === 'function') loadTutorialVideo();
      show('tutorial', null);
    };
    const header = $('header');
    if (header) header.append(guide);
    let start = groups[0];
    try { start = groups.find(g => g.key === localStorage.getItem('studio-tab')) || start; } catch (e) { /* ignora */ }
    show(start.key, start.tab);

    /* --- Schede extra dei pacchetti speciali (Planeswalker, Saga, Class...) ---
       Il codice originale aggiunge una scheda con tabs.innerHTML += ..., che ricrea tutte le schede
       e cancella i nostri comandi. Rimetto le 3 schede e sposto il pannello extra nel gruppo giusto. */
    const EXTRA = {
      planeswalker: ['text', tx('ui.abilita_del_planeswalker'), tx('ui.per_ogni_abilita_altezza_del')],
      saga: ['text', tx('ui.capitoli_della_saga'), tx('ui.per_ogni_capitolo_altezza_del')],
      class: ['text', tx('ui.livelli_della_classe'), tx('ui.altezza_del_riquadro_di_ogni')],
      // Le stanze si fanno dall'elenco "Stanze" (scheda Testo): qui resta solo il colore dei muri.
      dungeon: ['frame', tx('dungeon.wallsTitle'), tx('dungeon.wallsHint')],
      mysticalArchive: ['frame', tx('ui.barre_del_titolo_e_del'), null],
      mysticalArchiveHorizontal: ['frame', tx('ui.barre_del_titolo_e_del'), null],
      neoBasics: ['frame', tx('ui.barra_del_titolo'), null],
      qrCode: ['images', tx('ui.codice_qr'), null],
    };
    const extraText = [
      [/^Adjust the height .*(Planeswalker|Saga) ability/i, HIDE], [/^Adjust the height of each Class level/i, HIDE],
      [/^Use the following textbox to specify your room/i, HIDE],
      [/^(First|Second|Third|Fourth) (Ability|Level):?$/i, m => ({ Ability: tx('ui.abilita'), Level: tx('ui.livello') })[m[2][0].toUpperCase() + m[2].slice(1).toLowerCase()] + ({ first: 1, second: 2, third: 3, fourth: 4 })[m[1].toLowerCase()]],
      [/^Invert textbox colors/i, tx('ui.inverti_i_colori_dei_riquadri')],
      [/^Select the dungeon wall color/i, tx('ui.colore_dei_muri')],
      [/^Adjust the title bar's height/i, tx('ui.altezza_della_barra_del_titolo')], [/^Adjust the title bar's width/i, tx('ui.larghezza_della_barra_del_titolo')],
      [/^Adjust the type bar's width/i, tx('ui.larghezza_della_barra_del_tipo')], [/^Enter the URL of your decklist/i, tx('ui.indirizzo_url_della_lista_del')],
    ];
    const fieldNames = { height: tx('ui.altezza'), cost: tx('ui.fedelta'), shift: tx('ui.spostamento'), chapters: tx('ui.capitoli') };
    const tidyExtra = (id, s, title, hint) => {
      s.querySelectorAll('h5').forEach(h => {
        const t = norm(h.textContent);
        for (const [re, to] of extraText) {
          const m = t.match(re);
          if (!m) continue;
          if (to === HIDE) h.classList.add('st-gone'); else h.textContent = typeof to === 'function' ? to(m) : to;
          if (id === 'saga') h.textContent = h.textContent.replace(tx('ui.abilita_2'), tx('ui.capitolo'));
          break;
        }
      });
      s.querySelectorAll('input[id]').forEach(i => {
        const m = i.id.match(/-(height|cost|shift|chapters)-\d+$/);
        if (!m || i.closest('.st-lab')) return;
        const wrap = make('label', 'st-lab');
        i.before(wrap);
        wrap.append(make('span', null, fieldNames[m[1]]), i);
      });
      s.querySelectorAll('.input-grid').forEach(g => { if (g.querySelector('.st-lab')) g.classList.add('st-extra-grid'); });
      // Caselle senza etichetta: diventano interruttori con il testo del titolo sopra.
      s.querySelectorAll('input[type=checkbox]').forEach(c => {
        if (c.closest('label')) return;
        const h = c.previousElementSibling;
        const lab = make('label', 'checkbox-container input', (h && h.tagName === 'H5' ? norm(h.textContent) : '') + ' ');
        c.before(lab);
        c.className = '';
        lab.append(c, make('span', 'checkmark'));
        if (h && h.tagName === 'H5') h.classList.add('st-gone');
      });
      relabel(s);
      const head = make('h2', 'st-sub', title);
      s.prepend(head);
      if (hint) head.after(make('p', 'st-extra-hint', hint));
      s.classList.add('st-extra');
    };
    const ours = () => [pill, ...groups.map(g => g.tab)];
    const adoptTabs = () => {
      const keep = ours();
      const found = [];
      [...tabs.children].forEach(t => {
        if (keep.includes(t)) return;
        const m = (t.getAttribute('onclick') || '').match(/toggleCreatorTabs\(\s*event\s*,\s*[`'"]([^`'"]+)/);
        if (m && !keep.some(k => k.textContent === t.textContent)) found.push([m[1], norm(t.textContent)]);
      });
      if ([...tabs.children].length !== keep.length || keep.some((k, i) => tabs.children[i] !== k)) {
        tabObserver.disconnect();
        tabs.replaceChildren(...keep);
        tabObserver.observe(tabs, { childList: true });
      }
      found.forEach(([id, label]) => {
        if (groups.some(g => g.parts.some(([p]) => p === id))) return;
        const [key, title, hint] = EXTRA[id] || ['frame', label, null];
        const g = groups.find(x => x.key === key) || groups[0];
        g.parts.push([id]);
        const place = (tries = 0) => {
          const s = sec(id);
          if (!s) { if (tries < 20) setTimeout(() => place(tries + 1), 100); return; }
          if (!s.classList.contains('st-extra')) tidyExtra(id, s, title, hint);
          s.classList.toggle('hidden', !g.tab.classList.contains('selected'));
          // Il pallino "nuovo" solo per i pannelli che si vedono (quello dei planeswalker è sostituito dall'elenco delle abilità).
          if (!g.tab.classList.contains('selected') && id !== 'planeswalker' && id !== 'station') g.tab.classList.add('st-new');
        };
        place();
      });
      movePill(pillTab);
    };
    const tabObserver = new MutationObserver(adoptTabs);
    tabObserver.observe(tabs, { childList: true });
    groups.forEach(g => g.tab.addEventListener('click', () => g.tab.classList.remove('st-new')));
    adoptTabs();

    /* --- Rifiniture: ordine, etichette, testi generati dal codice originale --- */
    /* Info in basso alla carta: un'area in più nel selettore della scheda Testo ("Info in basso"). */
    (() => {
      const textSec = sec('text'), infoSec = sec('bottomInfo'), textOpts = $('#text-options');
      if (!textSec || !infoSec || !textOpts) return;
      let picker = textOpts;
      while (picker.parentElement && picker.parentElement !== textSec) picker = picker.parentElement;
      picker.classList.add('st-area-picker');
      infoSec.classList.add('st-info-off');
      const chip = make('h4', 'selectable text-option st-info-chip', tx('info.area'));
      chip.tabIndex = 0;
      chip.setAttribute('role', 'button');
      const setInfo = on => {
        textSec.classList.toggle('st-info-mode', on);
        infoSec.classList.toggle('st-info-off', !on);
        chip.classList.toggle('selected', on);
      };
      chip.addEventListener('click', e => { e.stopPropagation(); setInfo(true); });
      chip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setInfo(true); } });
      textOpts.addEventListener('click', e => { const o = e.target.closest('.text-option'); if (o && o !== chip) setInfo(false); }, true);
      // Card Conjurer ricrea le aree a ogni cambio di cornice: rimetto la voce in fondo.
      const place = () => { if (textOpts.lastElementChild !== chip) textOpts.append(chip); };
      new MutationObserver(place).observe(textOpts, { childList: true });
      place();
    })();

    /* Planeswalker: un'unica area "Abilità" nel selettore della scheda Testo, al posto di Abilità 1-4 e Fedeltà.
       Sopra il campo di testo c'è l'elenco delle abilità (costo, anteprima, ×) e la fedeltà iniziale; il campo con la
       barra dei simboli scrive l'abilità scelta. Costi e altezze vanno nei campi nascosti di Card Conjurer
       (#planeswalker-cost-i, #planeswalker-height-i) e poi planeswalkerEdited() ridisegna. */
    (() => {
      const textOpts = $('#text-options'), editor = $('#text-editor');
      if (!textOpts || !editor) return;
      const host = editor.closest('.readable-background');
      const isPwCard = () => !!(card.text && card.text.ability0 && /^planeswalker/i.test(card.version || ''));
      const keys = () => (card.text ? Object.keys(card.text) : []);
      const selKey = () => keys()[typeof selectedTextIndex !== 'undefined' ? selectedTextIndex : 0] || '';
      const select = key => { const i = keys().indexOf(key); const chip = i >= 0 && textOpts.children[i]; if (chip) chip.click(); };
      const field = (k, i) => document.getElementById('planeswalker-' + k + '-' + i);
      const count = () => (card.planeswalker && card.planeswalker.count) || 0;
      const shown = c => String(c || '').replace(/-/g, '−');
      let lastAbility = 0, rebalanceTimer = 0;
      const aboveKey = 'studioPwAbove', belowKey = 'studioPwBelow';
      const zones = [[aboveKey, 'pw.above'], [belowKey, 'pw.below']];
      const legacy = new WeakSet();
      const loadAreas = window.loadTextOptions;
      window.loadTextOptions = function (areas, replace = true) {
        if (!replace || !areas?.ability0 || !/^planeswalker/i.test(card.version || '')) return loadAreas.apply(this, arguments);
        const previous = card.text;
        if (areas === previous && !areas[aboveKey]) legacy.add(card);
        const next = { ...areas };
        // Abilità oltre la quarta: ricaricando la versione Card Conjurer rimette solo le sue 4 aree; le altre restano.
        Object.keys(previous || {}).filter(k => /^ability\d+$/.test(k) && !next[k]).forEach(k => { next[k] = { ...previous[k] }; });
        for (const [key, label] of zones) {
          next[key] = areas[key] || {
            name: tx(label), text: previous?.[key]?.text || '', fontSize: previous?.[key]?.fontSize || 0,
            x: 0.136, width: 0.7907, y: areas.ability0.y, height: 0, size: 0.024,
          };
        }
        return loadAreas.call(this, next, replace);
      };

      // Chip "Abilità" nel selettore, prima di "Info in basso".
      const chip = make('h4', 'selectable text-option st-pw-chip', tx('pw.abilities'));
      chip.tabIndex = 0;
      chip.setAttribute('role', 'button');
      chip.addEventListener('click', e => { e.stopPropagation(); select('ability' + Math.min(lastAbility, Math.max(0, count() - 1))); });
      chip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chip.click(); } });
      const place = () => {
        const info = textOpts.querySelector('.st-info-chip');
        if (chip.parentElement !== textOpts || chip.nextElementSibling !== info) textOpts.insertBefore(chip, info || null);
      };

      // Elenco delle abilità e fedeltà, sopra il campo di testo.
      const box = make('div', 'st-pw');
      const list = make('div', 'st-pw-list');
      const add = make('button', 'st-link st-pw-add', tx('pw.add'));
      add.type = 'button';
      const loyRow = make('div', 'st-orow st-pw-loyalty');
      const loyText = make('div', 'st-orow-text');
      loyText.append(make('span', 'st-orow-name', tx('pw.loyalty')), make('span', 'st-orow-hint', tx('pw.loyaltyHint')));
      const loyCtrl = make('div', 'st-orow-ctrl');
      const stepper = make('div', 'st-stepper');
      const minus = make('button', 'st-step', '−'); minus.type = 'button'; minus.setAttribute('aria-label', tx('pw.less'));
      const loyInput = make('input', 'input'); loyInput.type = 'text'; loyInput.setAttribute('aria-label', tx('pw.loyalty'));
      const plus = make('button', 'st-step', '+'); plus.type = 'button'; plus.setAttribute('aria-label', tx('pw.more'));
      stepper.append(minus, loyInput, plus);
      loyCtrl.append(stepper);
      loyRow.append(loyText, loyCtrl);
      box.append(make('div', 'st-pw-head', tx('pw.abilities')), list, add, loyRow);
      host.prepend(box);
      const setLoyalty = v => {
        if (!card.text.loyalty) return;
        card.text.loyalty.text = v;
        loyInput.value = v;
        rebalance();
      };
      loyInput.addEventListener('input', () => setLoyalty(loyInput.value.trim()));
      [[minus, -1], [plus, 1]].forEach(([b, d]) => b.addEventListener('click', () => {
        const n = parseInt(loyInput.value, 10);
        setLoyalty(String(Math.max(0, (isNaN(n) ? 0 : n) + d)));
      }));

      const measure = document.createElement('canvas').getContext('2d');
      const lineCount = (text, width) => {
        let lines = 0;
        for (const paragraph of text.replace(/\{(?:i|\/i|b|\/b)\}/gi, '').split('\n')) {
          lines++;
          let line = '';
          for (const word of paragraph.split(/\s+/)) {
            const next = line ? line + ' ' + word : word;
            if (line && measure.measureText(next).width > width) { lines++; line = word; }
            else line = next;
          }
        }
        return lines;
      };
      // Quante abilità: Card Conjurer ne prevede 4; se ne servono di più aggiungo le aree "abilityN" e i loro campi.
      const MAX_ABILITIES = 8;
      const slots = () => Object.keys(card.text || {}).filter(k => /^ability\d+$/.test(k)).length;
      const ensureSlots = n => {
        for (let i = slots(); i < Math.min(n, MAX_ABILITIES); i++) {
          const base = card.text['ability' + (i - 1)];
          if (!base) break;
          window.loadTextOptions({ ['ability' + i]: { ...base, name: 'Ability ' + (i + 1), text: '', fontSize: 0 } }, false);
        }
        window.planeswalkerEnsureInputs?.(slots());
      };
      const apply = (costs, texts, n) => {
        const above = card.text[aboveKey], below = card.text[belowKey];
        if (!above || !below || !field('height', 0)) return;
        ensureSlots(n);
        const tall = /tall|compleated/i.test(card.version);
        const tot = scaleHeight(tall ? 0.3572 : 0.2915);
        const startY = above.y;
        const entries = [
          ...(String(above.text || '').trim() ? [{ obj: above, zone: 'above' }] : []),
          ...Array.from({ length: n }, (_, i) => ({ obj: card.text['ability' + i], index: i })),
          ...(String(below.text || '').trim() ? [{ obj: below, zone: 'below' }] : []),
        ];
        for (let i = 0; i < slots(); i++) {
          card.text['ability' + i].text = texts[i] || '';
          field('cost', i).value = i < n ? (costs[i] || '') : '';
          field('height', i).value = 0;
        }
        above.height = below.height = 0;
        card.text.ability0.y = startY;

        const initialLoyalty = String(card.text.loyalty?.text || '').trim();
        const shieldTop = initialLoyalty ? card.text.loyalty.y - (card.text.loyalty.height || 0.05) * 0.35 : null;
        const footerInset = shieldTop === null ? 0 : Math.max(0, tot + scaleHeight(startY - shieldTop + 0.002));
        const layoutAt = size => entries.map(({ obj, index, zone }, i) => {
          const base = zone ? Math.round(size * 0.78) : size;
          const effective = Math.max(1, base + (parseInt(obj.fontSize, 10) || 0));
          measure.font = effective + 'px ' + (obj.font || 'mplantin');
          // Con 5 o più abilità i simboli sono compatti e il testo parte prima (vedi versionPlaneswalker.js).
          const left = zone || !costs[index] ? 0.136 : n >= 5 ? (window.PLANESWALKER_COMPACT_TEXT_X || 0.14) : 0.18;
          const right = initialLoyalty && i === entries.length - 1 && zone !== 'below' ? card.text.loyalty.x - 0.012 : 0.9267;
          const lines = lineCount(obj.text || '', scaleWidth(right - left) * 0.985);
          const inset = zone === 'below' ? footerInset : 0;
          // Un'abilità con il simbolo del costo non è più bassa del simbolo, altrimenti i simboli vicini si accavallano.
          const minimum = !zone && costs[index] ? scaleHeight(n >= 5 ? 0.03 : 0.045) : 0;
          return { base, lines, effective, inset, height: Math.max(minimum, lines * effective + scaleHeight(zone ? 0.0105 : 0.008)) + inset };
        });
        let size = scaleHeight(0.0305), rows = layoutAt(size);
        const required = () => rows.reduce((sum, row) => sum + row.height, 0);
        while (required() > tot && size > Math.max(1, scaleHeight(0.012))) rows = layoutAt(--size);
        const needed = required();
        const spare = Math.max(0, tot - needed);
        const defaultRows = window.planeswalkerAbilityLayout?.[Number(tall)]?.[n - 1];
        const available = Math.max(0, tot - entries.length);
        let used = 0, reserved = 0;
        entries.forEach(({ obj, index, zone }, i) => {
          const row = rows[i];
          const extra = n ? (zone ? 0 : spare / n) : spare / entries.length;
          reserved += needed > tot ? row.height * available / needed + 1 : row.height + extra;
          const height = (i === entries.length - 1 ? tot : Math.round(reserved)) - used;
          obj.size = row.base / card.height;
          obj.y = startY + used / card.height;
          obj.height = height / card.height;
          if (zone === 'below') obj.studioTextHeight = Math.max(1, height - row.inset) / card.height;
          if (!zone) {
            field('height', index).value = height;
            if (costs[index] && defaultRows) {
              const lineCenter = Math.max(0, (height - row.lines * row.effective) / 2) + row.effective * 0.425;
              field('shift', index).value = Math.round(card.height * (startY - defaultRows[index]) + used + lineCenter);
            }
          }
          used += height;
        });
        if (!n) card.text.ability0.y = startY + above.height;
        card.studioPwCount = n;
        if (typeof planeswalkerEdited === 'function') planeswalkerEdited();
        render();
      };
      const model = () => ({
        costs: Array.from({ length: slots() }, (_, i) => (card.planeswalker && card.planeswalker.abilities[i]) || ''),
        texts: Array.from({ length: slots() }, (_, i) => card.text['ability' + i].text || ''),
        n: count(),
      });
      const separate = (costs, texts) => {
        const first = costs.findIndex(Boolean);
        if (first < 0) return { above: texts.join('\n'), below: '', costs: [], texts: [] };
        const last = costs.findLastIndex(Boolean);
        return {
          above: texts.slice(0, first).join('\n'), below: texts.slice(last + 1).join('\n'),
          costs: costs.slice(first, last + 1), texts: texts.slice(first, last + 1),
        };
      };
      const applySections = ({ above, below, costs, texts }) => {
        card.text[aboveKey].text = above;
        card.text[belowKey].text = below;
        // Ogni abilità ha il suo riquadro (fino a MAX_ABILITIES); oltre, le ultime si uniscono nell'ultimo riquadro.
        if (texts.length > MAX_ABILITIES) texts = [...texts.slice(0, MAX_ABILITIES - 1), texts.slice(MAX_ABILITIES - 1).map((text, i) => {
          const cost = costs[i + MAX_ABILITIES - 1];
          return i > 0 && cost ? cost + ': ' + text : text;
        }).join('\n')];
        apply(costs, texts, texts.length);
      };
      window.__studioPwImportRules = rules => {
        if (!isPwCard() || !card.text[aboveKey] || !field('height', 0)) return;
        const costs = [], texts = [];
        for (const line of String(rules || '').split(/\r?\n/).filter(line => line.trim())) {
          const ability = line.match(/^([+−–-](?:\d+|X)|0):\s*/i);
          texts.push(line.slice(ability ? ability[0].length : 0).replace(/\([^()]*\)/g, '{i}$&{/i}'));
          costs.push(ability ? ability[1].replace(/[−–]/g, '-') : '');
        }
        applySections(separate(costs, texts));
        sync();
      };
      const rebalance = () => {
        const m = model();
        apply(m.costs, m.texts, card.studioPwCount ?? m.n);
      };
      window.__studioPwRefresh = keepCount => {
        if (!isPwCard() || !card.text[aboveKey] || !field('height', 0)) return;
        const m = model();
        if (legacy.has(card)) {
          legacy.delete(card);
          const n = card.studioPwCount ?? m.n;
          const sections = separate(m.costs.slice(0, n), m.texts.slice(0, n));
          const first = m.costs.slice(0, n).findIndex(Boolean);
          const last = m.costs.slice(0, n).findLastIndex(Boolean);
          if (sections.above) card.text[aboveKey].fontSize = card.text.ability0.fontSize || 0;
          if (sections.below) card.text[belowKey].fontSize = card.text['ability' + (last + 1)].fontSize || 0;
          // Spostando le abilità nei primi riquadri, mantengo le loro regolazioni tipografiche.
          sections.texts.forEach((text, i) => {
            const key = 'ability' + i;
            const source = card.text['ability' + (first + i)];
            card.text[key] = { ...source, name: card.text[key].name };
          });
          applySections(sections);
        } else {
          const n = keepCount ? (card.studioPwCount ?? m.n) : m.n;
          if (keepCount && card.studioPwCount == null && m.texts.every(t => !String(t).trim())) m.costs = ['+1', '-2', '-7', ''];
          apply(m.costs, m.texts, n);
        }
        sync();
      };
      const loadSaved = window.loadCard;
      window.loadCard = async function () {
        const result = await loadSaved.apply(this, arguments);
        if (isPwCard()) {
          const restored = card;
          const refresh = (tries = 0) => {
            if (card !== restored) return;
            if (field('height', 0)) window.__studioPwRefresh(true);
            else if (tries < 30) setTimeout(() => refresh(tries + 1), 50);
          };
          refresh();
        }
        return result;
      };
      // Dopo il ripristino Card Conjurer può ancora rimettere le sue tre abilità predefinite (caricando la versione):
      // a caricamento finito rimetto quelle della carta.
      document.addEventListener('studio-ready', () => {
        const again = (tries = 0) => {
          if (!isPwCard()) return;
          if (typeof planeswalkerEdited === 'function' && field('height', 0)) window.__studioPwRefresh(true);
          else if (tries < 30) setTimeout(() => again(tries + 1), 100);
        };
        setTimeout(again, 400);
      });

      // Menu del costo: valori comuni, "nessuno" (abilità statica) e un valore libero.
      const costMenu = (btn, i) => {
        if (openPop && openPop.anchor === btn) { closePop(); return; }
        const pop = make('div', 'st-pop st-pw-costs');
        const grid = make('div', 'st-pw-cost-grid');
        ['+1', '+2', '+3', '+X', '0', '-1', '-2', '-3', '-4', '-5', '-6', '-7', '-8', '-X'].forEach(v => {
          const b = make('button', 'st-chip', shown(v)); b.type = 'button';
          b.onclick = () => { closePop(); setCost(i, v); };
          grid.append(b);
        });
        const none = make('button', 'st-link', tx('pw.static')); none.type = 'button';
        none.onclick = () => { closePop(); setCost(i, ''); };
        const free = make('input', 'st-field'); free.placeholder = tx('pw.custom');
        free.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); closePop(); setCost(i, free.value.trim().replace(/−/g, '-')); } });
        pop.append(grid, none, free);
        showPop(pop, btn, 220);
      };
      const setCost = (i, v) => { const m = model(); m.costs[i] = v; apply(m.costs, m.texts, m.n); };
      const remove = i => {
        const m = model();
        if (m.n <= 1) return;
        m.costs.splice(i, 1); m.costs.push('');
        m.texts.splice(i, 1); m.texts.push('');
        apply(m.costs, m.texts, m.n - 1);
        select('ability' + Math.max(0, Math.min(i, m.n - 2)));
      };
      add.onclick = () => {
        const m = model();
        if (m.n >= MAX_ABILITIES) return;
        ensureSlots(m.n + 1);
        m.costs[m.n] = m.n === 0 ? '+1' : '-1';
        m.texts[m.n] = '';
        apply(m.costs, m.texts, m.n + 1);
        select('ability' + m.n);
        editor.focus();
      };

      const moveAbility = (from, direction) => {
        const m = model();
        const to = from + direction;
        if (to < 0 || to >= m.n) return;

        clearTimeout(rebalanceTimer);
        const fromKey = 'ability' + from, toKey = 'ability' + to;
        const selected = selKey();
        const first = card.text[fromKey], second = card.text[toKey];
        // Nome e posizione verticale appartengono al riquadro. La formattazione segue il testo.
        card.text[fromKey] = { ...second, name: first.name, y: first.y };
        card.text[toKey] = { ...first, name: second.name, y: second.y };
        [m.texts[from], m.texts[to]] = [m.texts[to], m.texts[from]];
        [m.costs[from], m.costs[to]] = [m.costs[to], m.costs[from]];
        apply(m.costs, m.texts, m.n);
        if (selected === fromKey) select(toKey);
        if (selected === toKey) select(fromKey);
        // Il cambio di selezione aggiorna la lista nel prossimo tick.
        setTimeout(() => {
          const row = list.children[to];
          const next = row?.querySelector(direction < 0 ? '.st-pw-move-up' : '.st-pw-move-down');
          (next?.disabled ? row.querySelector('.st-pw-move:not(:disabled)') : next)?.focus();
        }, 0);
      };

      const render = () => {
        const m = model(), cur = selKey();
        list.replaceChildren(...m.costs.slice(0, m.n).map((c, i) => {
          const row = make('div', 'st-pw-row');
          if (cur === 'ability' + i) row.classList.add('st-on');
          const cb = make('button', 'st-pw-cost', c ? shown(c) : '—'); cb.type = 'button';
          cb.title = tx('pw.costTitle'); cb.setAttribute('aria-label', tx('pw.costTitle') + ' ' + (i + 1));
          cb.onclick = () => costMenu(cb, i);
          const tb = make('button', 'st-pw-text', String(m.texts[i] || '').replace(/\{[^}]*\}/g, '').trim() || tx('pw.empty')); tb.type = 'button';
          if (!m.texts[i]) tb.classList.add('st-pw-placeholder');
          tb.onclick = () => { select('ability' + i); editor.focus(); };
          const x = make('button', 'st-icon-btn st-pw-remove'); x.type = 'button'; x.setAttribute('aria-label', tx('pw.remove'));
          x.hidden = m.n <= 1;
          x.onclick = () => remove(i);
          const controls = make('div', 'st-pw-controls');
          [[-1, 'up', 'pw.moveUp'], [1, 'down', 'pw.moveDown']].forEach(([direction, side, key]) => {
            const move = make('button', 'st-icon-btn st-pw-move st-pw-move-' + side);
            move.type = 'button';
            move.disabled = i + direction < 0 || i + direction >= m.n;
            move.title = tx(key).replace('{n}', i + 1);
            move.setAttribute('aria-label', move.title);
            move.onclick = () => moveAbility(i, direction);
            controls.append(move);
          });
          controls.append(x);
          row.append(cb, tb, controls);
          return row;
        }));
        add.hidden = m.n >= MAX_ABILITIES;
        if (document.activeElement !== loyInput) loyInput.value = (card.text.loyalty && card.text.loyalty.text) || '';
      };
      const sync = () => {
        const pw = isPwCard();
        document.body.classList.toggle('st-is-pw', pw);
        place();
        // Le aree Abilità 1-4 e Fedeltà non compaiono nel selettore: si scelgono dall'elenco.
        keys().forEach((k, i) => {
          const option = textOpts.children[i];
          if (!option || option === chip) return;
          option.classList.toggle('st-pw-area', (pw && /^(ability\d|loyalty)$/.test(k)) || (!!window.__studioIsSaga?.() && /^ability\d$/.test(k))
            || (/^dungeonRoom\d+$/.test(k) && /^dungeon$/i.test(card.version || '') && !!card.studioDungeon?.rooms?.length));
          const side = k === aboveKey ? 'above' : k === belowKey ? 'below' : '';
          if (side && !option.dataset.pwZone) {
            option.dataset.pwZone = side;
            option.tabIndex = 0;
            option.setAttribute('role', 'button');
            option.addEventListener('keydown', e => {
              if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); option.click(); }
            });
          }
        });
        const k = selKey();
        const onAbility = pw && /^ability\d$/.test(k);
        if (pw && k === 'loyalty') { select('ability0'); return; }
        if (onAbility) lastAbility = +k.slice(-1);
        chip.hidden = !pw;
        chip.classList.toggle('selected', onAbility);
        box.hidden = !onAbility;
        const isZone = pw && (k === aboveKey || k === belowKey);
        host.classList.toggle('st-pw-empty-abilities', onAbility && !count());
        if (onAbility || isZone) {
          const lab = [...host.querySelectorAll('h5.input-description')].find(h => !box.contains(h));
          if (lab?.firstChild) {
            lab.firstChild.textContent = (isZone ? card.text[k].name : tx('pw.textOf').replace('{n}', +k.slice(-1) + 1)) + ' ';
          }
        }
        if (onAbility) render();
      };
      textOpts.addEventListener('click', e => { if (e.target.closest('.text-option')) setTimeout(sync, 0); });
      new MutationObserver(() => setTimeout(sync, 0)).observe(textOpts, { childList: true });
      // Scrivendo, l'anteprima si aggiorna subito e le altezze dopo una pausa.
      const scheduleLayout = () => {
        if (!isPwCard() || !/^(?:ability\d|studioPwAbove|studioPwBelow)$/.test(selKey())) return;
        if (/^ability/.test(selKey())) render();
        clearTimeout(rebalanceTimer);
        rebalanceTimer = setTimeout(rebalance, 500);
      };
      editor.addEventListener('input', scheduleLayout);
      $('#text-editor-font-size')?.addEventListener('input', scheduleLayout);
      // Riquadri scuri (inverte i colori delle fasce delle abilità): nelle Altre opzioni del testo.
      const inv = $('#planeswalker-invert');
      if (inv) {
        const r = make('div', 'st-orow st-pw-invert');
        const tt = make('div', 'st-orow-text'); tt.append(make('span', 'st-orow-name', tx('pw.invert')), make('span', 'st-orow-hint', tx('pw.invertHint')));
        const lab = make('label', 'checkbox-container input st-switch-only'); const cb = make('input'); cb.type = 'checkbox'; cb.checked = inv.checked;
        cb.setAttribute('aria-label', tx('pw.invert'));
        lab.append(cb, make('span', 'checkmark'));
        cb.onchange = () => { inv.checked = cb.checked; if (typeof invertPlaneswalkerColors === 'function') invertPlaneswalkerColors(); };
        const c = make('div', 'st-orow-ctrl'); c.append(lab); r.append(tt, c);
        box.append(r);
      }
      sync();
    })();

    /* Campi con codici interni di Card Conjurer: chi scrive vede solo il testo, i codici li rimette Studio.
       - Caso: tre sezioni separate da //{bar}// (Testo · Per risolvere · Risolto)
       - Classe, livello 1: promemoria e testo separati da {lns}{bar}{lns}
       - Livellatori, Livello 2/3: "LEVEL\n{fontsizeN}1-5" → si vede solo "1-5"
       - Dungeon, stanze: "Room 1{lns}{fontmplantin}{fontsize-8}Effect." → Nome · Effetto
       Il campo di testo mostra la sezione scelta; il valore che Card Conjurer legge e scrive è il testo intero. */
    (() => {
      const editor = $('#text-editor'), textOpts = $('#text-options');
      if (!editor || !textOpts || typeof window.textEdited !== 'function') return;
      const nativeValue = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value');
      const raw = { get: () => nativeValue.get.call(editor), set: v => nativeValue.set.call(editor, v) };
      const LEVEL_PREFIX = /^([^\n{]*)\n\{fontsize-?[\d.]+\}/;
      const ROOM_SEP = /((?:\{lns\}| {3})\{fontmplantin\}\{fontsize-?[\d.]+\})/;
      const CODECS = [
        { test: (key, v) => key === 'case' && /^case$/i.test(v), sections: ['codec.caseText', 'codec.caseSolve', 'codec.caseSolved'],
          split: t => { const p = String(t).split('//{bar}//'); while (p.length < 3) p.push(''); return [p[0], p[1], p.slice(2).join('//{bar}//')]; },
          join: p => p.join('//{bar}//') },
        { test: (key, v) => key === 'level0c' && /^class$/i.test(v), sections: ['codec.classReminder', 'codec.classLevel1'],
          split: t => { const p = String(t).split('{lns}{bar}{lns}'); return p.length > 1 ? [p[0], p.slice(1).join('{lns}{bar}{lns}')] : ['', p[0]]; },
          join: p => (p[0] ? p[0] + '{lns}{bar}{lns}' : '') + p[1] },
        { test: (key, v) => /^level[23]$/.test(key) && /^levelers$/i.test(v), sections: null,
          split: t => [String(t).replace(LEVEL_PREFIX, '')],
          join: (p, old) => { const m = String(old || '').match(LEVEL_PREFIX); return (m ? m[0] : 'LEVEL\n{fontsize' + (typeof scaleHeight === 'function' ? scaleHeight(0.0162) : 46) + '}') + p[0]; } },
        { test: (key, v) => /^dungeonRoom\d+$/.test(key) && /^dungeon$/i.test(v), sections: ['codec.roomName', 'codec.roomEffect'],
          split: t => { const p = String(t).split(ROOM_SEP); return p.length >= 3 ? [p[0], p.slice(2).join('')] : [p[0], '']; },
          join: (p, old) => { const m = String(old || '').match(ROOM_SEP); return p[0] + (m ? m[1] : '{lns}{fontmplantin}{fontsize-8}') + p[1]; } },
      ];
      let section = 0;
      const keyNow = () => (card.text ? Object.keys(card.text)[typeof selectedTextIndex !== 'undefined' ? selectedTextIndex : 0] : '') || '';
      const codecNow = () => { const k = keyNow(); return k && card.text?.[k] ? CODECS.find(c => c.test(k, card.version || '')) : null; };
      // Valore del campo: Card Conjurer ci mette il testo intero; il campo mostra solo la sezione scelta.
      Object.defineProperty(editor, 'value', {
        configurable: true,
        get() { return raw.get(); },
        set(v) {
          const c = codecNow(), k = keyNow();
          if (c && card.text[k] && v === card.text[k].text) { const parts = c.split(v); section = Math.min(section, parts.length - 1); raw.set(parts[section] ?? ''); }
          else raw.set(v);
          paintBar();
        },
      });
      const origEdited = window.textEdited;
      window.textEdited = function () {
        const c = codecNow(), k = keyNow();
        if (!c) return origEdited.apply(this, arguments);
        const old = card.text[k].text;
        const parts = c.split(old);
        parts[section] = typeof curlyQuotes === 'function' ? curlyQuotes(raw.get()) : raw.get();
        card.text[k].text = c.join(parts, old);
        if (typeof drawTextBuffer === 'function') drawTextBuffer();
        if (typeof autoFrameBuffer === 'function') autoFrameBuffer();
      };
      // Sezioni: una riga di voci sopra il campo, come gli altri selettori di secondo livello.
      const bar = make('div', 'st-seg st-codec-bar');
      bar.hidden = true;
      editor.closest('.readable-background')?.querySelector('#text-editor')?.before(bar);
      function paintBar() {
        const c = codecNow();
        bar.hidden = !c || !c.sections;
        if (bar.hidden) { bar.replaceChildren(); return; }
        bar.replaceChildren(...c.sections.map((key, i) => {
          const b = make('button', 'st-seg-btn' + (i === section ? ' st-on' : ''), tx(key));
          b.type = 'button';
          b.onclick = () => { section = i; const k = keyNow(); raw.set(c.split(card.text[k].text)[i] ?? ''); paintBar(); editor.focus(); };
          return b;
        }));
      }
      // Cambiando area si riparte dalla prima sezione.
      textOpts.addEventListener('click', e => { if (e.target.closest('.text-option')) { section = 0; setTimeout(() => { const c = codecNow(), k = keyNow(); if (c && card.text[k]) raw.set(c.split(card.text[k].text)[0] ?? ''); paintBar(); }, 0); } }, true);
      // Stazioni: sopra il testo delle abilità 2 e 3 il campo della soglia dell'insegna ("12+"), che Card Conjurer
      // tiene in card.station.badgeValues (e nella sua scheda Station, nascosta).
      const badgeRow = make('div', 'st-station-badge');
      const badgeLabel = make('label', 'st-field-label', tx('station.badge'));
      const badgeInput = make('input', 'st-field');
      badgeInput.type = 'text'; badgeInput.placeholder = '12+'; badgeInput.id = 'st-station-badge';
      badgeLabel.htmlFor = badgeInput.id;
      badgeRow.append(badgeLabel, badgeInput);
      badgeRow.hidden = true;
      bar.before(badgeRow);
      const badgeIndex = () => { const m = keyNow().match(/^ability([12])$/); return m && /^station/i.test(card.version || '') && card.station ? +m[1] : 0; };
      function paintBadge() {
        const i = badgeIndex();
        badgeRow.hidden = !i;
        if (i && document.activeElement !== badgeInput) badgeInput.value = card.station.badgeValues?.[i] || '';
      }
      badgeInput.addEventListener('input', () => {
        const i = badgeIndex();
        if (!i) return;
        card.station.badgeValues = card.station.badgeValues || ['', '', ''];
        card.station.badgeValues[i] = badgeInput.value.trim();
        const cc = document.querySelector('#station-badge-value-' + i);
        if (cc) cc.value = card.station.badgeValues[i];
        if (typeof stationEdited === 'function') { try { stationEdited(); } catch (e) { /* scheda Station non pronta */ } }
        if (typeof drawCard === 'function') drawCard();
      });
      const paintBarCodec = paintBar;
      paintBar = function () { paintBarCodec(); paintBadge(); };
      window.__studioCodecRefresh = () => { const c = codecNow(), k = keyNow(); if (c && card.text[k]) raw.set(c.split(card.text[k].text)[section] ?? ''); paintBar(); };
    })();

    /* Saghe: un'unica area "Capitoli" nella scheda Testo, al posto di Abilità 1-4. Sopra il campo di testo l'elenco
       dei capitoli (numeri romani, anteprima, sposta, ×) e "+ Aggiungi". Un clic sui numeri li accorpa (I → I, II → I, II, III).
       Numeri e altezze vanno nei campi nascosti di Card Conjurer (#saga-chapters-i, #saga-height-i) e poi sagaEdited(). */
    (() => {
      const textOpts = $('#text-options'), editor = $('#text-editor');
      if (!textOpts || !editor) return;
      const host = editor.closest('.readable-background');
      // Riquadri quanti servono (Card Conjurer ne ha 4: gli altri si aggiungono come per le abilità dei planeswalker);
      // ogni riquadro ha la sua lista di capitoli, anche non consecutivi (Blink: I, III e II, IV).
      const MAX_ROWS = 10, MAX_CHAPTERS = 12;
      const roman = n => typeof romanNumeral === 'function' ? romanNumeral(n) : String(n);
      const isSaga = () => !!(card.text && card.text.ability0 && card.saga && /^saga/i.test(card.version || ''));
      window.__studioIsSaga = isSaga;
      const keys = () => (card.text ? Object.keys(card.text) : []);
      const selKey = () => keys()[typeof selectedTextIndex !== 'undefined' ? selectedTextIndex : 0] || '';
      const select = key => { const i = keys().indexOf(key); const o = i >= 0 && textOpts.children[i]; if (o) o.click(); };
      const field = (k, i) => document.getElementById('saga-' + k + '-' + i);
      let lastRow = 0, layoutTimer = 0;
      const model = () => {
        const n = card.saga?.count || 0;
        let next = 1;
        return Array.from({ length: n }, (_, i) => {
          const count = Math.max(1, parseInt(card.saga.abilities[i], 10) || 1);
          const nums = typeof sagaChapterNumbers === 'function' ? sagaChapterNumbers(i, count, next) : Array.from({ length: count }, (_, k) => next + k);
          next = Math.max(next, ...nums) + 1;
          return { nums, text: card.text['ability' + i]?.text || '' };
        });
      };
      // Numeri senza buchi: i capitoli usati diventano 1..K nello stesso ordine; i riquadri rimasti vuoti spariscono.
      const compact = rows => {
        rows = rows.filter(r => r.nums.length);
        const used = [...new Set(rows.flatMap(r => r.nums))].sort((a, b) => a - b);
        return rows.map(r => ({ ...r, nums: r.nums.map(n => used.indexOf(n) + 1).sort((a, b) => a - b) }));
      };
      const slots = () => Object.keys(card.text || {}).filter(k => /^ability\d+$/.test(k)).length;
      const ensureSlots = n => {
        for (let i = slots(); i < Math.min(n, MAX_ROWS); i++) {
          const base = card.text['ability' + (i - 1)];
          if (!base) break;
          window.loadTextOptions({ ['ability' + i]: { ...base, name: 'Ability ' + (i + 1), text: '', fontSize: 0 } }, false);
        }
        if (typeof sagaEnsureInputs === 'function') sagaEnsureInputs(slots());
      };
      // Altezze proporzionali al testo, con spazio per i numeri accorpati; totale come le tre righe di Card Conjurer.
      const apply = rows => {
        if (!isSaga() || !field('height', 0)) return;
        rows = compact(rows).slice(0, MAX_ROWS);
        ensureSlots(rows.length);
        const tot = 0.1786 * 3;
        const weight = r => Math.max(String(r.text || '').replace(/\{[^}]*\}/g, '').length / 30 + 1, r.nums.length * 1.4);
        const sum = rows.reduce((a, r) => a + weight(r), 0) || 1;
        card.saga.chapters = rows.map(r => r.nums);
        for (let i = 0; i < slots(); i++) {
          const r = rows[i];
          if (!field('height', i)) continue;
          card.text['ability' + i].text = r ? r.text : '';
          field('chapters', i).value = r ? r.nums.length : 0;
          field('height', i).value = r ? Math.round(scaleHeight(tot * weight(r) / sum)) : 0;
        }
        if (typeof sagaEdited === 'function') sagaEdited();
        if (typeof drawTextBuffer === 'function') drawTextBuffer();
        render();
      };
      const used = rows => rows.reduce((a, r) => Math.max(a, ...r.nums), 0);
      // Titolo del campo di testo: "Testo del capitolo II, III".
      window.__studioSagaLabel = i => { const rows = model(); return rows[i] ? tx('saga.textOf').replace('{n}', label(rows, i)) : ''; };
      const label = (rows, i) => rows[i].nums.map(roman).join(', ');

      const chip = make('h4', 'selectable text-option st-pw-chip st-saga-chip', tx('saga.chapters'));
      chip.tabIndex = 0;
      chip.setAttribute('role', 'button');
      chip.addEventListener('click', e => { e.stopPropagation(); select('ability' + Math.min(lastRow, Math.max(0, model().length - 1))); });
      chip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chip.click(); } });
      // "Capitoli" sta subito prima di "Abilità" (dei planeswalker), che a sua volta sta prima di "Info in basso".
      // Mirare anche lui a "Info in basso" faceva spostare a vicenda le due voci all'infinito (pagina lentissima).
      const place = () => {
        const anchor = textOpts.querySelector('.st-pw-chip:not(.st-saga-chip):not(.st-dungeon-chip)') || textOpts.querySelector('.st-info-chip');
        if (chip.parentElement !== textOpts || chip.nextElementSibling !== anchor) textOpts.insertBefore(chip, anchor || null);
      };
      const box = make('div', 'st-pw st-saga');
      const list = make('div', 'st-pw-list');
      const add = make('button', 'st-link st-pw-add', tx('saga.add'));
      add.type = 'button';
      // Che i numeri si premono lo dicono la freccia nel pulsante (come nei menu a tendina) e questa riga.
      box.append(make('div', 'st-pw-head', tx('saga.chapters')), make('div', 'st-saga-hint', tx('saga.hint')), list, add);
      host.prepend(box);
      add.onclick = () => {
        const rows = model();
        if (rows.length >= MAX_ROWS || used(rows) >= MAX_CHAPTERS) return;
        rows.push({ nums: [used(rows) + 1], text: '' });
        apply(rows);
        select('ability' + (rows.length - 1));
        editor.focus();
      };
      const render = () => {
        const rows = model(), cur = selKey();
        list.replaceChildren(...rows.map((r, i) => {
          const row = make('div', 'st-pw-row');
          if (cur === 'ability' + i) row.classList.add('st-on');
          const nb = make('button', 'st-pw-cost st-saga-num'); nb.type = 'button';
          nb.append(make('span', null, label(rows, i)));
          nb.title = tx('saga.merge');
          nb.setAttribute('aria-label', tx('saga.merge') + ': ' + label(rows, i));
          nb.setAttribute('aria-haspopup', 'true');
          nb.onclick = () => pick(nb, i);
          const tb = make('button', 'st-pw-text', String(r.text || '').replace(/\{[^}]*\}/g, '').trim() || tx('saga.empty')); tb.type = 'button';
          if (!r.text) tb.classList.add('st-pw-placeholder');
          tb.onclick = () => { select('ability' + i); editor.focus(); };
          const controls = make('div', 'st-pw-controls');
          [[-1, 'up', 'saga.moveUp'], [1, 'down', 'saga.moveDown']].forEach(([d, side, key]) => {
            const mv = make('button', 'st-icon-btn st-pw-move st-pw-move-' + side); mv.type = 'button';
            mv.disabled = i + d < 0 || i + d >= rows.length;
            mv.title = tx(key); mv.setAttribute('aria-label', mv.title);
            mv.onclick = () => { const m = model(); [m[i], m[i + d]] = [m[i + d], m[i]]; apply(m); select('ability' + (i + d)); };
            controls.append(mv);
          });
          const x = make('button', 'st-icon-btn st-pw-remove'); x.type = 'button'; x.setAttribute('aria-label', tx('saga.remove'));
          x.hidden = rows.length <= 1;
          x.onclick = () => { const m = model(); m.splice(i, 1); apply(m); select('ability' + Math.max(0, Math.min(i, m.length - 1))); };
          controls.append(x);
          row.append(nb, tb, controls);
          return row;
        }));
        add.hidden = rows.length >= MAX_ROWS || used(rows) >= MAX_CHAPTERS;
        // Il titolo del campo ("Testo del capitolo I, III") segue i numeri anche quando cambiano.
        const n = /^ability\d+$/.test(cur) ? +cur.slice(7) : -1;
        const lab = host.querySelector('h5.input-description');
        if (n >= 0 && rows[n] && lab && lab.firstChild) lab.firstChild.textContent = tx('saga.textOf').replace('{n}', label(rows, n)) + ' ';
      };
      // Scelta dei capitoli di un riquadro: tutti i numeri della saga più uno nuovo. Un numero preso da un altro
      // riquadro passa a questo; il menu resta aperto per sceglierne altri.
      const pick = (btn, i) => {
        if (openPop && openPop.anchor === btn) { closePop(); return; }
        const rows = model();
        const pop = make('div', 'st-pop st-pw-costs st-saga-pick');
        pop.append(make('div', 'st-pw-head', tx('saga.pickTitle')));
        const grid = make('div', 'st-pw-cost-grid');
        const top = Math.min(MAX_CHAPTERS, used(rows) + 1);
        for (let n = 1; n <= top; n++) {
          const mine = rows[i].nums.includes(n);
          const b = make('button', 'st-chip' + (mine ? ' st-on' : ''), roman(n)); b.type = 'button';
          b.setAttribute('aria-pressed', String(mine));
          if (mine && rows[i].nums.length === 1) b.disabled = true;
          b.onclick = () => {
            const m = model();
            if (m[i].nums.includes(n)) m[i].nums = m[i].nums.filter(x => x !== n);
            else { m.forEach(r => { r.nums = r.nums.filter(x => x !== n); }); m[i].nums.push(n); }
            // I riquadri svuotati spariscono: questo riquadro scala di tanti posti quanti ne spariscono sopra.
            const at = i - m.slice(0, i).filter(r => !r.nums.length).length;
            closePop();
            apply(m);
            const again = list.children[at]?.querySelector('.st-saga-num');
            if (again) pick(again, at);
          };
          grid.append(b);
        }
        pop.append(grid, make('div', 'st-orow-hint', tx('saga.pickHint')));
        showPop(pop, btn, 220);
      };
      // Importa: la frase di promemoria va nel suo spazio, i capitoli ("I —", "II, III —") nei riquadri.
      const fromRoman = r => { const v = { I: 1, V: 5, X: 10 }; let n = 0; for (let k = 0; k < r.length; k++) { const a = v[r[k]], b = v[r[k + 1]] || 0; n += a < b ? -a : a; } return n; };
      window.__studioSagaImport = oracle => {
        if (!isSaga() || !field('height', 0)) return;
        const rows = [], notes = [];
        String(oracle || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach(line => {
          const m = line.match(/^((?:[IVX]+)(?:\s*,\s*[IVX]+)*)\s*[—–-]\s*(.*)$/);
          if (m) rows.push({ nums: m[1].split(',').map(r => fromRoman(r.trim())), text: m[2] });
          else notes.push(line);
        });
        if (!rows.length) return;
        if (card.text.reminder) card.text.reminder.text = notes.map(n => /^\(.*\)$/.test(n) ? '{i}' + n + '{/i}' : n).join('\n');
        apply(rows);
      };
      const sync = () => {
        const saga = isSaga();
        place();
        keys().forEach((k, i) => {
          const o = textOpts.children[i];
          if (o && o !== chip && /^ability\d+$/.test(k)) o.classList.toggle('st-pw-area', saga || o.classList.contains('st-pw-area') && /^planeswalker/i.test(card.version || ''));
        });
        const k = selKey();
        const onRow = saga && /^ability\d+$/.test(k);
        if (onRow) lastRow = +k.slice(7);
        chip.hidden = !saga;
        chip.classList.toggle('selected', onRow);
        box.hidden = !onRow;
        if (onRow) render();
      };
      // Dopo un caricamento (ripristino, cambio di parte o di faccia) Card Conjurer non ricalcola le posizioni dei
      // capitoli: senza questo i capitoli dopo il primo restano in cima alla carta, sopra il nome.
      const relayout = (tries = 0) => {
        if (!isSaga()) return;
        if (!field('height', 0) || typeof sagaEdited !== 'function') { if (tries < 30) setTimeout(() => relayout(tries + 1), 100); return; }
        // Le liste dei capitoli sono la fonte: Card Conjurer, ricaricando la versione, rimette le sue tre altezze uguali.
        const chapters = card.saga?.chapters;
        if (Array.isArray(chapters) && chapters.length) apply(chapters.map((nums, i) => ({ nums: [...nums], text: card.text['ability' + i]?.text || '' })));
        else { if (typeof fixSagaInputs === 'function') fixSagaInputs(); sagaEdited(); render(); }
      };
      const loadSaved = window.loadCard;
      window.loadCard = async function () {
        const result = await loadSaved.apply(this, arguments);
        relayout();
        return result;
      };
      document.addEventListener('studio-ready', () => relayout());
      textOpts.addEventListener('click', e => { if (e.target.closest('.text-option')) setTimeout(sync, 0); });
      new MutationObserver(() => setTimeout(sync, 0)).observe(textOpts, { childList: true });
      editor.addEventListener('input', () => {
        if (!isSaga() || !/^ability\d+$/.test(selKey())) return;
        render();
        clearTimeout(layoutTimer);
        layoutTimer = setTimeout(() => apply(model()), 500);
      });
      sync();
    })();

    /* Planechase: la cornice segue il testo come all'import (Fenomeno, o la misura del riquadro da 1 a 6 secondo la
       lunghezza delle regole) e, scegliendo il pacchetto a mano, al posto del testo inglese con i codici di Card
       Conjurer ("{planechase}Whenever you roll {chaos}, ") un inizio pulito in italiano. --- */
    (() => {
      const textOpts = $('#text-options'), editor = $('#text-editor');
      if (!textOpts || !editor) return;
      const CC_DEFAULT = /^\s*\{planechase\}Whenever you roll \{chaos\},\s*$/i;
      let timer = 0;
      const fit = () => {
        if (!/^planechase$/i.test(card.version || '') || !card.text?.rules) return;
        const r = card.text.rules;
        if (CC_DEFAULT.test(r.text || '')) { r.text = tx('plane.defaultRules'); if (typeof drawTextBuffer === 'function') drawTextBuffer(); }
        const phen = /^\s*(Phenomenon|Fenomeno)\b/i.test(card.text.type?.text || '');
        const n = String(r.text || '').replace(/\{[^}]*\}/g, 'x').length;
        const size = n > 260 ? 1 : n > 200 ? 2 : n > 150 ? 3 : n > 100 ? 4 : n > 60 ? 5 : 6;
        const want = 'Planar Frame (' + (phen ? 'Phenomenon' : size) + ')';
        const cur = card.frames.find(f => /^Planar Frame/.test(f.name || ''));
        if (cur && cur.name !== want && availableFrames.some(f => f.name === want)) window.__studioSwapFrames?.(f => /^Planar Frame/.test(f.name), [want]);
      };
      new MutationObserver(() => setTimeout(fit, 0)).observe(textOpts, { childList: true });
      editor.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(fit, 600); });
    })();

    /* Dungeon: un'unica area "Stanze" nella scheda Testo, al posto di Dungeon Room 1…N. Sopra il campo di testo
       l'elenco delle stanze in ordine di lettura: nome (apre la stanza: Nome della stanza / Effetto), uscite (menu
       "Da qui si va in", più stanze insieme), × per toglierla, e "+ Aggiungi stanza". Ogni cambio rifà la pianta
       con __studioDungeonBuild (righe, colonne e porte calcolate). Le stanze stanno in card.studioDungeon. */
    (() => {
      const textOpts = $('#text-options'), editor = $('#text-editor');
      if (!textOpts || !editor) return;
      const host = editor.closest('.readable-background');
      const SEP_RE = /(?:\{lns\}| {3})\{fontmplantin\}\{fontsize-?[\d.]+\}/;
      const isDg = () => /^dungeon$/i.test(card.version || '') && !!card.studioDungeon?.rooms?.length;
      const keys = () => (card.text ? Object.keys(card.text) : []);
      const selKey = () => keys()[typeof selectedTextIndex !== 'undefined' ? selectedTextIndex : 0] || '';
      const select = key => { const i = keys().indexOf(key); const o = i >= 0 && textOpts.children[i]; if (o) o.click(); };
      const order = () => card.studioDungeon.order || card.studioDungeon.rooms.map((r, i) => i);
      // Stanze come sono ora: quelle salvate, con nome ed effetto presi dai campi (l'utente li cambia lì).
      const model = () => {
        const rooms = card.studioDungeon.rooms.map(r => ({ name: r.name, effect: r.effect, to: [...(r.to || [])] }));
        order().forEach((i, k) => {
          const t = card.text?.['dungeonRoom' + (k + 1)]?.text;
          if (t == null || !rooms[i]) return;
          const p = String(t).split(SEP_RE);
          rooms[i].name = p[0]; rooms[i].effect = p.slice(1).join('');
        });
        return rooms;
      };
      const clean = t => String(t || '').replace(/\{[^}]*\}/g, '').trim();
      let lastRoom = 0, timer = 0;
      const rebuild = (rooms, focus) => {
        window.__studioDungeonBuild(rooms);
        setTimeout(() => {
          sync();
          if (focus != null) { const k = order().indexOf(focus); if (k >= 0) select('dungeonRoom' + (k + 1)); }
        }, 60);
      };
      const exitsLabel = n => n === 0 ? tx('dungeon.exits0') : n === 1 ? tx('dungeon.exits1') : tx('dungeon.exitsN').replace('{n}', n);

      const chip = make('h4', 'selectable text-option st-pw-chip st-dungeon-chip', tx('dungeon.rooms'));
      chip.tabIndex = 0;
      chip.setAttribute('role', 'button');
      chip.addEventListener('click', e => { e.stopPropagation(); select('dungeonRoom' + Math.min(lastRoom + 1, order().length)); });
      chip.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chip.click(); } });
      // "Stanze" sta subito prima di "Capitoli" (Saghe), che sta prima di "Abilità" e poi "Info in basso": ognuna
      // ha la sua voce di riferimento. Mirare tutte a "Info in basso" le fa scambiare di posto all'infinito.
      const place = () => {
        const anchor = textOpts.querySelector('.st-saga-chip') || textOpts.querySelector('.st-pw-chip:not(.st-dungeon-chip)') || textOpts.querySelector('.st-info-chip');
        if (chip.parentElement !== textOpts || chip.nextElementSibling !== anchor) textOpts.insertBefore(chip, anchor || null);
      };
      const box = make('div', 'st-pw st-dungeon');
      const list = make('div', 'st-pw-list');
      const add = make('button', 'st-link st-pw-add', tx('dungeon.add'));
      add.type = 'button';
      box.append(make('div', 'st-pw-head', tx('dungeon.rooms')), make('div', 'st-saga-hint', tx('dungeon.hint')), list, add);
      host.prepend(box);
      // Nuova stanza in fondo: le stanze che finivano il dungeon ora portano a lei.
      add.onclick = () => {
        const rooms = model(), n = rooms.length;
        rooms.forEach(r => { if (!r.to.length) r.to.push(n); });
        rooms.push({ name: tx('dungeon.newRoom'), effect: '', to: [] });
        rebuild(rooms, n);
        setTimeout(() => editor.focus(), 120);
      };
      // Togliere una stanza non spezza il percorso: chi portava a lei porta dove portava lei.
      const remove = i => {
        const rooms = model(), gone = rooms[i];
        rooms.forEach(r => { if (r.to.includes(i)) r.to = [...new Set([...r.to.filter(j => j !== i), ...gone.to])]; });
        rooms.splice(i, 1);
        rooms.forEach(r => { r.to = r.to.filter(j => j !== i).map(j => j > i ? j - 1 : j); });
        rebuild(rooms, Math.max(0, Math.min(i, rooms.length - 1)));
      };
      const render = () => {
        const rooms = model(), cur = selKey();
        list.replaceChildren(...order().map((i, k) => {
          const r = rooms[i];
          const row = make('div', 'st-pw-row');
          if (cur === 'dungeonRoom' + (k + 1)) row.classList.add('st-on');
          const tb = make('button', 'st-pw-text', clean(r.name) || tx('dungeon.empty')); tb.type = 'button';
          if (!clean(r.name)) tb.classList.add('st-pw-placeholder');
          tb.onclick = () => { select('dungeonRoom' + (k + 1)); editor.focus(); };
          const eb = make('button', 'st-pw-cost st-saga-num st-dg-exits'); eb.type = 'button';
          eb.append(make('span', null, exitsLabel(r.to.length)));
          const names = r.to.map(j => clean(rooms[j]?.name)).filter(Boolean).join(', ');
          eb.title = names ? tx('dungeon.pickTitle') + ': ' + names : tx('dungeon.exits0');
          eb.setAttribute('aria-label', eb.title);
          eb.setAttribute('aria-haspopup', 'true');
          eb.onclick = () => pick(eb, i);
          const controls = make('div', 'st-pw-controls');
          const x = make('button', 'st-icon-btn st-pw-remove'); x.type = 'button';
          x.setAttribute('aria-label', tx('dungeon.remove')); x.title = tx('dungeon.remove');
          x.hidden = rooms.length <= 1;
          x.onclick = () => remove(i);
          controls.append(x);
          row.append(tb, eb, controls);
          return row;
        }));
      };
      // Uscite di una stanza: tutte le stanze tranne lei e quelle da cui si arriva a lei (niente giri chiusi).
      const pick = (btn, i) => {
        if (openPop && openPop.anchor === btn) { closePop(); return; }
        const rooms = model();
        const before = new Set([i]);
        for (let changed = true; changed;) { changed = false; rooms.forEach((r, k) => { if (!before.has(k) && r.to.some(j => before.has(j))) { before.add(k); changed = true; } }); }
        const pop = make('div', 'st-pop st-pw-costs st-dg-pick');
        pop.append(make('div', 'st-pw-head', tx('dungeon.pickTitle')));
        const grid = make('div', 'st-dg-pick-list');
        order().forEach(k => {
          if (before.has(k)) return;
          const on = rooms[i].to.includes(k);
          const b = make('button', 'st-chip' + (on ? ' st-on' : ''), clean(rooms[k].name) || tx('dungeon.empty')); b.type = 'button';
          b.setAttribute('aria-pressed', String(on));
          b.onclick = () => {
            const m = model();
            m[i].to = m[i].to.includes(k) ? m[i].to.filter(j => j !== k) : [...m[i].to, k];
            closePop();
            rebuild(m);
            setTimeout(() => { const again = list.children[order().indexOf(i)]?.querySelector('.st-dg-exits'); if (again) pick(again, i); }, 90);
          };
          grid.append(b);
        });
        if (!grid.children.length) grid.append(make('div', 'st-orow-hint', tx('dungeon.pickNone')));
        pop.append(grid, make('div', 'st-orow-hint', tx('dungeon.pickHint')));
        showPop(pop, btn, 260);
      };
      const sync = () => {
        const dg = isDg();
        // "Muri del dungeon" (scheda Cornice) solo quando la carta è un Dungeon.
        const isDungeon = /^dungeon$/i.test(card.version || '');
        document.querySelector('#creator-menu-dungeon')?.classList.toggle('st-off', !isDungeon);
        // Le stanze di un Dungeon aperto prima non restano attaccate a un'altra carta.
        if (!isDungeon && card.studioDungeon) delete card.studioDungeon;
        // Dungeon scelto a mano dal menu Cornici: invece della pianta di esempio di Card Conjurer ("Room 1… Effect."),
        // una pianta semplice da modificare: Ingresso → due stanze → Stanza finale.
        if (isDungeon && !card.studioDungeon && document.querySelector('#dungeon-input') && !sync.building) {
          sync.building = true;
          const eff = tx('dungeon.defEffect');
          window.__studioDungeonBuild([
            { name: tx('dungeon.defEntrance'), effect: eff, to: [1, 2] },
            { name: tx('dungeon.roomN').replace('{n}', 1), effect: eff, to: [3] },
            { name: tx('dungeon.roomN').replace('{n}', 2), effect: eff, to: [3] },
            { name: tx('dungeon.defLast'), effect: eff, to: [] },
          ]);
          setTimeout(() => { sync.building = false; }, 500);
        }
        place();
        keys().forEach((k, i) => {
          const o = textOpts.children[i];
          if (o && o !== chip && /^dungeonRoom\d+$/.test(k)) o.classList.toggle('st-pw-area', dg);
        });
        const k = selKey();
        const onRow = dg && /^dungeonRoom\d+$/.test(k);
        if (onRow) lastRoom = +k.slice(11) - 1;
        chip.hidden = !dg;
        chip.classList.toggle('selected', onRow);
        box.hidden = !onRow;
        if (onRow) render();
      };
      window.__studioDungeonSync = sync;
      textOpts.addEventListener('click', e => { if (e.target.closest('.text-option')) setTimeout(sync, 0); });
      new MutationObserver(() => setTimeout(sync, 0)).observe(textOpts, { childList: true });
      // Scrivendo: l'elenco segue subito, la pianta (altezze delle righe) dopo una pausa.
      editor.addEventListener('input', () => {
        if (!isDg() || !/^dungeonRoom\d+$/.test(selKey())) return;
        render();
        clearTimeout(timer);
        timer = setTimeout(() => rebuild(model()), 700);
      });
      sync();
    })();

    /* Due pannelli agganciati a destra (come "Modifica livello"), così la carta resta visibile:
       "Le mie carte" (carte salvate, elimina, backup) e "Importa" (una carta esistente da Scryfall).
       Ne resta aperto uno alla volta. */
    const sidePanels = [];
    const sidePanel = (titleKey, nodes) => {
      const panel = make('div', 'st-side-panel');
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'false');
      panel.tabIndex = -1;
      panel.hidden = true;
      const head = make('div', 'st-library-head');
      const title = make('h2', 'st-dialog-title', tx(titleKey));
      title.id = 'st-panel-' + titleKey.replace(/\W/g, '-');
      panel.setAttribute('aria-labelledby', title.id);
      const x = make('button', 'st-icon-btn st-library-close');
      x.type = 'button';
      x.setAttribute('aria-label', tx('folder.close'));
      head.append(title, x);
      const body = make('div', 'st-side-body');
      nodes.filter(Boolean).forEach(n => body.append(n));
      panel.append(head, body);
      menu.append(panel); // dentro il pannello dei controlli: i campi prendono gli stessi stili
      let back = null;
      const onKey = e => { if (e.key === 'Escape' && !document.querySelector('.st-backdrop, .st-pop')) { e.preventDefault(); api.close(); } };
      const api = {
        panel,
        open: () => { sidePanels.forEach(p => p !== api && p.close(true)); back = document.activeElement; panel.hidden = false; panel.focus(); document.addEventListener('keydown', onKey, true); },
        close: quiet => { if (panel.hidden) return; panel.hidden = true; document.removeEventListener('keydown', onKey, true); if (back && !quiet) back.focus(); },
      };
      x.onclick = () => api.close();
      sidePanels.push(api);
      return api;
    };
    const imp = sec('import');
    const [savedBlock, importBlock] = imp ? [...imp.querySelectorAll(':scope > .readable-background')] : [];
    const moreBlock = imp && imp.querySelector(':scope > details.st-more');
    const myCards = imp && savedBlock ? sidePanel('cards.title', [savedBlock, moreBlock]) : null;
    const importer = imp && importBlock ? sidePanel('import.title', [importBlock]) : null;
    if (imp) imp.classList.add('st-gone');
    if (importBlock) {
      // Il titolo del pannello dice già "Importa": l'etichetta del campo dice cosa scrivere.
      const h = importBlock.querySelector('h5.input-description');
      if (h) h.firstChild.textContent = tx('import.nameLabel') + ' ';
    }
    /* Importa: una stampa normale invece della più recente (che a volte è una promo, una versione speciale o "funny").
       Se la stampa scelta è insolita chiedo a Scryfall la stampa predefinita della carta (cards/named).
       Anche l'elenco delle illustrazioni mette prima quelle delle stampe normali. Con "Mostra tutte le stampe"
       o un'altra lingua resta tutto com'era. */
    const oddPrint = c => !!c && (c.promo || c.digital || c.full_art || c.textless || c.oversized
      || ['funny', 'memorabilia', 'token', 'alchemy', 'promo', 'minigame', 'vanguard', 'box', 'arsenal', 'spellbook', 'from_the_vault', 'premium_deck'].includes(c.set_type)
      || (c.border_color && c.border_color !== 'black')
      || (c.frame_effects || []).some(f => ['showcase', 'extendedart', 'inverted', 'etched', 'fullart'].includes(f)));
    if (typeof window.importCard === 'function' && !window.importCard.studio) {
      const origImportCard = window.importCard;
      const better = async function (cards) {
        const all = $('#importAllPrints') && $('#importAllPrints').checked;
        const lang = ($('#import-language') || {}).value || 'en';
        // Prima le carte che si chiamano esattamente come il nome cercato (o una loro faccia): "Blink" non deve
        // proporre Momentary Blink, e "Soldier" (pedina, scelta dai suggerimenti) non Soldier of the Grey Host.
        // Poi, a parità, emblemi e pedine in fondo: per un nome parziale la prima voce resta una carta vera.
        if (Array.isArray(cards)) {
          const isToken = c => /token|emblem/i.test(c.layout || '') || c.set_type === 'token' || /\b(emblem|token)\b/i.test(c.type_line || '');
          const norm = v => String(v || '').trim().toLowerCase();
          const wanted = norm($('#import-name')?.value);
          const exact = c => !!wanted && (norm(c.name) === wanted || String(c.name || '').split('//').some(n => norm(n) === wanted));
          cards = cards.map((c, i) => [exact(c) ? 0 : 1, isToken(c) ? 1 : 0, i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).map(x => x[3]);
        }
        if (!all && Array.isArray(cards) && lang === 'en') {
          for (let i = 0; i < cards.length; i++) {
            if (!oddPrint(cards[i]) || !cards[i].name) continue;
            try {
              const r = await fetch('https://api.scryfall.com/cards/named?exact=' + encodeURIComponent(cards[i].name), { headers: { Accept: 'application/json' } });
              const d = r.ok ? await r.json() : null;
              if (d && d.oracle_id === cards[i].oracle_id && !oddPrint(d)) cards[i] = d;
            } catch (e) { /* senza rete resta la stampa trovata */ }
          }
        }
        return origImportCard.call(this, cards);
      };
      better.studio = true;
      window.importCard = better;
    }
    const seriesFaces = new WeakSet();
    const printInfo = new WeakMap();
    window.__studioPrintInfo = face => printInfo.get(face);
    /* Tipo di Studio di una carta, faccia o parte importata: un solo posto per tutte le importazioni
       (carta singola, facce di bifronti e modali, pedine bifronti, carte reversibili, parti delle fusioni).
       Il tipo viene dalla riga del tipo della faccia, la struttura dal formato (layout) della stampa.
       Le carte divise avranno il loro tipo con la loro sistemazione. */
    const STRUCTURE_OF = { transform: 'dfc', double_faced_token: 'dfc', reversible_card: 'dfc', modal_dfc: 'modal', meld: 'meld' };
    const kindOf = (face, printing) => {
      const layout = printing?.layout || face?.layout || 'normal';
      const type = String(face?.type_line || '');
      let kind = 'normal';
      // Divise: classica, Fuse (parola chiave della carta) o Aftermath; le metà stanno sulla stessa faccia.
      // Scryfall non ha un layout "aftermath": sono "split" con la parola chiave Aftermath.
      const keywords = printing?.keywords || [];
      const faces2 = printing?.card_faces || face?.card_faces || [];
      // Pacchetti presi da cardconjurer.app (2026-12-08): Presagi (adventure con "Omen"), Prepare, Stanze (split "Room"), Stazioni.
      if (layout === 'adventure' && /\bOmen\b/.test(faces2[1]?.type_line || '')) kind = 'omen';
      else if (layout === 'prepare') kind = 'prepare';
      else if (layout === 'split' && /\bRoom\b/.test(faces2[0]?.type_line || type)) kind = 'room';
      else if ((printing?.keywords || face?.keywords || []).includes('Station')) kind = 'station';
      else if (layout === 'adventure') kind = 'adventure';
      else if (layout === 'leveler') kind = 'leveler';
      // Altri tipi con una cornice apposita in Card Conjurer (tabella SPECIAL_KINDS nel modulo del tipo di carta).
      else if (['flip', 'class', 'case', 'prototype', 'mutate', 'planar', 'vanguard', 'emblem'].includes(layout)) kind = layout;
      else if ((printing?.keywords || face?.keywords || []).includes('Spree')) kind = 'spree';
      else if (/\bAttraction\b/.test(type)) kind = 'attraction';
      else if (/\bConspiracy\b/.test(type)) kind = 'conspiracy';
      else if (/\bDungeon\b/.test(type)) kind = 'dungeon';
      else if (layout === 'split' || layout === 'aftermath') kind = keywords.includes('Aftermath') || layout === 'aftermath' ? 'aftermath' : keywords.includes('Fuse') ? 'fuse' : 'split';
      else if (/\bPlaneswalker\b/.test(type)) kind = 'pw';
      else if (/\bSaga\b/.test(type)) kind = 'saga';
      else if (/\bBattle\b/.test(type)) kind = 'battle';
      else if (/\b(?:Token|Emblem)\b/.test(type) || ['token', 'double_faced_token', 'emblem'].includes(layout)) kind = 'token';
      return { kind, structure: STRUCTURE_OF[layout] || 'single', layout };
    };
    window.__studioKindOf = kindOf;
    const processPrint = window.processScryfallCard;
    window.processScryfallCard = function (print, cards) {
      const first = cards.length;
      const result = processPrint.apply(this, arguments);
      cards.slice(first).forEach((face, index) => {
        if (print.layout === 'art_series') seriesFaces.add(face);
        // Pedine ed emblemi stanno in espansioni a parte ("tfrc"): il simbolo stampato è quello dell'espansione madre.
        // Scryfall mette il codice madre solo nell'espansione: le loro sono "t" + codice madre ("tfrc" → "frc").
        if (print.set_type === 'token' && face && typeof face === 'object' && /^t[a-z0-9]{3,}$/i.test(face.set || '')) face.set = print.parent_set_code || face.set.slice(1);
        printInfo.set(face, { print, index });
      });
      return result;
    };
    if (typeof window.artFromScryfall === 'function' && !window.artFromScryfall.studio) {
      const origArt = window.artFromScryfall;
      const sortedArt = function (list) {
        if (!Array.isArray(list)) return origArt.call(this, list);
        const selected = typeof scryfallCard !== 'undefined' && scryfallCard?.[$('#import-index')?.value];
        const sameArtwork = c => !!selected?.illustration_id && c.illustration_id === selected.illustration_id;
        const rank = c => sameArtwork(c) ? 0 : oddPrint(c) ? 2 : 1;
        const ordered = list.filter(c => !seriesFaces.has(c)).sort((a, b) => rank(a) - rank(b));
        if (selected?.image_uris?.art_crop && selected.artist && !ordered.some(sameArtwork)
            && list.some(c => c.name === selected.name)) ordered.unshift(selected);
        const seriesByArt = new Map(list.filter(c => seriesFaces.has(c) && c.illustration_id && c.image_uris?.art_crop)
          .map(c => [c.illustration_id, c.image_uris.art_crop]));
        return origArt.call(this, ordered.map(c => {
          const series = seriesByArt.get(c.illustration_id);
          return series ? { ...c, studioArtSeries: series } : c;
        }));
      };
      sortedArt.studio = true;
      window.artFromScryfall = sortedArt;
    }

    // La scansione di una Art Series può essere ruotata. Riconosciamo il verso
    // confrontando la porzione già stampata con finestre della scansione più ampia.
    const orientSeries = (crop, full) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const raster = (source, angle) => {
        const sideways = Math.abs(angle) === 90;
        const w = sideways ? source.naturalHeight : source.naturalWidth;
        const h = sideways ? source.naturalWidth : source.naturalHeight;
        const ratio = 110 / Math.max(w, h);
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        ctx.translate(canvas.width / 2, canvas.height / 2);
        ctx.rotate(angle * Math.PI / 180);
        const dw = sideways ? canvas.height : canvas.width;
        const dh = sideways ? canvas.width : canvas.height;
        ctx.filter = 'blur(1.4px)';
        ctx.drawImage(source, -dw / 2, -dh / 2, dw, dh);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        const gray = new Float32Array(canvas.width * canvas.height);
        for (let i = 0; i < gray.length; i++) gray[i] = data[4 * i] * 0.299 + data[4 * i + 1] * 0.587 + data[4 * i + 2] * 0.114;
        return { width: canvas.width, height: canvas.height, gray };
      };
      const reference = raster(crop, 0);
      const points = [];
      for (let y = 0.16; y < 0.9; y += 0.097) {
        for (let x = 0.16; x < 0.9; x += 0.097) {
          points.push({ x, y, value: reference.gray[Math.floor(y * reference.height) * reference.width + Math.floor(x * reference.width)] });
        }
      }
      const n = points.length;
      const mean = points.reduce((sum, p) => sum + p.value, 0) / n;
      const vari = points.reduce((sum, p) => sum + (p.value - mean) ** 2, 0);
      const scores = [0, -90, 90, 180].map(angle => {
        const r = raster(full, angle);
        let best = -1;
        for (const stretch of [0.85, 0.9, 0.95, 1, 1.05, 1.1]) {
          const aspect = crop.naturalWidth / crop.naturalHeight * stretch;
          const maxWidth = Math.min(r.width, r.height * aspect);
          for (let f = 1; f >= 0.72; f -= 0.02) {
            const w = Math.round(f * maxWidth), h = Math.round(w / aspect);
            for (let y = 0; y + h <= r.height; y += 2) {
              for (let x = 0; x + w <= r.width; x += 2) {
                let sum = 0, squares = 0, cross = 0;
                for (const p of points) {
                  const v = r.gray[(y + Math.floor(p.y * h)) * r.width + x + Math.floor(p.x * w)];
                  sum += v;
                  squares += v * v;
                  cross += v * (p.value - mean);
                }
                const score = cross / Math.sqrt(vari * (squares - sum * sum / n));
                if (score > best) best = score;
              }
            }
          }
        }
        return { angle, score: best };
      }).sort((a, b) => b.score - a.score);
      const [best, next] = scores;
      const margin = best.score - next.score;
      // L'identificativo Scryfall ha già confermato che la scena è la stessa.
      // Accetto una corrispondenza meno precisa solo quando il verso è molto più netto degli altri.
      const confident = (best.score >= 0.76 && margin >= 0.035) || (best.score >= 0.70 && margin >= 0.12);
      return confident ? best.angle : null;
    };
    const loadArtwork = src => new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = src;
    });
    const artworkKey = src => {
      if (!src.startsWith('data:')) return src;
      let hash = 2166136261;
      for (let i = 0; i < src.length; i++) hash = Math.imul(hash ^ src.charCodeAt(i), 16777619);
      return 'data:' + src.length + ':' + (hash >>> 0);
    };
    let lastArtwork = '', lastArtworkKey = '';
    const currentArtworkKey = () => {
      if (lastArtwork !== art.src) {
        lastArtwork = art.src;
        lastArtworkKey = artworkKey(lastArtwork);
      }
      return lastArtworkKey;
    };
    const usesWideFrame = () => /borderless|extended|nickname/i.test(card.version || '');
    const windowPlacement = () => {
      const current = card.studioWindowArt;
      if (!current || !usesWideFrame() || current.key !== currentArtworkKey() || !card.artBounds || !card.text?.type) return null;
      const b = card.artBounds;
      const title = card.text.title;
      const y = Math.max(b.y, title ? title.y + title.height + 0.004 : b.y);
      const bottom = Math.min(b.y + b.height, card.text.type.y + 0.02);
      const height = bottom - y;
      return height > 0.1 ? { ...b, y, height } : null;
    };
    window.studioDrawArtBacking = ctx => {
      const area = windowPlacement();
      const full = card.studioFullArt;
      const backing = area ? card.studioWindowArt : full?.source === art.src ? full : null;
      if (!backing?.backing) return;
      ctx.fillStyle = backing.backing;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      if (area) {
        ctx.fillStyle = backing.topBacking || backing.backing;
        ctx.fillRect(0, 0, ctx.canvas.width, scaleY(area.y));
      }
    };
    window.studioClipArtWindow = ctx => {
      const b = windowPlacement();
      if (!b) return;
      ctx.beginPath();
      ctx.rect(scaleX(b.x), scaleY(b.y), scaleWidth(b.width), scaleHeight(b.height));
      ctx.clip();
    };

    // Alcuni ritagli con nome alternativo includono ancora il bordo della targhetta.
    // Cerco un bordo orizzontale nella fascia superiore prima di ritagliare i pixel.
    const isolateArtwork = (image, hasNameplate) => {
      const preview = document.createElement('canvas');
      const ctx = preview.getContext('2d', { willReadFrequently: true });
      const w = preview.width = 240;
      const h = preview.height = Math.min(540, Math.round(w * image.naturalHeight / image.naturalWidth));
      ctx.drawImage(image, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      const lum = (x, y) => {
        const i = (y * w + x) * 4;
        return data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
      };
      let top = 0;
      if (hasNameplate) {
        let best = 0.72;
        const left = Math.round(w * 0.18), right = w - left;
        for (let y = Math.max(2, Math.round(h * 0.018)); y < Math.round(h * 0.15); y++) {
          let rising = 0, falling = 0;
          for (let x = left; x < right; x++) {
            const delta = lum(x, y + 1) - lum(x, y - 1);
            if (delta > 22) rising++;
            if (delta < -22) falling++;
          }
          const score = Math.max(rising, falling) / (right - left);
          if (score >= best) {
            best = score;
            top = y + 2;
          }
        }
      }
      // Una campitura ricavata dal bordo inferiore chiude la carta fuori dall'area illustrata.
      const sampleBacking = y => {
        const rgb = [0, 0, 0];
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          rgb[0] += data[i]; rgb[1] += data[i + 1]; rgb[2] += data[i + 2];
        }
        return 'rgb(' + rgb.map(c => Math.round(c / w * 0.45)).join(',') + ')';
      };
      const backing = sampleBacking(Math.round(h * 0.94));
      const topBacking = sampleBacking(Math.max(top + 1, Math.round(h * 0.06)));
      if (!top) return { src: image.src, backing, topBacking };
      const offset = Math.ceil(top * image.naturalHeight / h);
      const output = document.createElement('canvas');
      output.width = image.naturalWidth;
      output.height = image.naturalHeight - offset;
      output.getContext('2d').drawImage(image, 0, offset, output.width, output.height, 0, 0, output.width, output.height);
      return { src: output.toDataURL('image/jpeg', 0.96), backing, topBacking };
    };
    const changeArt = window.changeArtIndex;
    let artSelection = 0;
    window.changeArtIndex = function () {
      const selection = ++artSelection;
      const target = card;
      const chosen = typeof scryfallArt !== 'undefined' && scryfallArt?.[$('#art-index')?.value];
      const originalSource = chosen?.image_uris?.art_crop;
      const namedFrame = !!chosen?.flavor_name || (chosen?.frame_effects || []).includes('showcase');
      if (!originalSource || (!chosen.studioArtSeries && !namedFrame && !usesWideFrame())) {
        delete card.studioWindowArt;
        delete card.studioFullArt;
        return changeArt.apply(this, arguments);
      }
      const priorArt = art.src;
      const stillCurrent = () => selection === artSelection && card === target && art.src === priorArt;
      const standalone = chosen.studioArtSeries ? loadArtwork(chosen.studioArtSeries).catch(() => null) : Promise.resolve(null);
      return Promise.all([loadArtwork(originalSource), standalone]).then(([cropped, full]) => {
        if (!stillCurrent()) return;
        if (full) {
          let angle = null;
          try { angle = orientSeries(cropped, full); } catch { /* Il ritaglio resta disponibile. */ }
          if (angle !== null) {
            delete card.studioWindowArt;
            const { backing } = isolateArtwork(full, false);
            card.studioFullArt = { source: full.src, angle, backing };
            return changeArt.call(this, full.src);
          }
        }
        const { src, backing, topBacking } = isolateArtwork(cropped, namedFrame);
        const wideFrame = usesWideFrame();
        const short = cropped.naturalWidth / cropped.naturalHeight >= 1.15;
        if (wideFrame && short) card.studioWindowArt = { key: artworkKey(src), backing, topBacking };
        else delete card.studioWindowArt;
        if (wideFrame && !short) card.studioFullArt = { source: src, angle: 0, backing };
        else delete card.studioFullArt;
        return changeArt.call(this, src);
      }).catch(() => {
        if (stillCurrent()) {
          delete card.studioWindowArt;
          delete card.studioFullArt;
          changeArt.apply(this, arguments);
        }
      });
    };

    // Per le fonti con un'estensione nota, mantengo l'intera altezza
    // dell'immagine e distribuisco l'eventuale eccedenza sui due lati.
    const fitArtworkHeight = (bounds, angle = 0) => {
      const sideways = Math.abs(angle) === 90;
      const width = sideways ? art.naturalHeight : art.naturalWidth;
      const height = sideways ? art.naturalWidth : art.naturalHeight;
      const zoom = scaleHeight(bounds.height) / height;
      const left = scaleWidth(bounds.x) + (scaleWidth(bounds.width) - width * zoom) / 2;
      const top = scaleHeight(bounds.y);
      $('#art-x').value = Math.round(left + (angle > 0 ? width * zoom : 0));
      $('#art-y').value = Math.round(top + (angle < 0 || angle === 180 ? height * zoom : 0));
      $('#art-zoom').value = (zoom * 100).toFixed(4);
      $('#art-rotate').value = angle;
      return artEdited();
    };

    (() => {
      const windowHeight = () => {
        if (card.version === 'planeswalkerRegular') return 0.46;
        if (card.version === 'planeswalkerTall') return 0.395;
        return 0;
      };
      const autoFit = window.autoFitArt;
      window.autoFitArt = function () {
        const height = windowHeight();
        const bounds = card.artBounds;
        if (bounds && art.complete && art.naturalHeight) {
          const area = windowPlacement();
          if (area) return fitArtworkHeight(area);
          const full = card.studioFullArt;
          if (full?.source === art.src) {
            if (height) bounds.height = 0.8143;
            return fitArtworkHeight(bounds, full.angle);
          }
        }
        if (height && bounds) bounds.height = height;
        return autoFit.apply(this, arguments);
      };

      const paper = document.createElement('canvas');
      const paperCtx = paper.getContext('2d');
      const rules = document.createElement('canvas');
      const rulesCtx = rules.getContext('2d');
      let paperMask = '';
      const draw = window.drawCard;
      window.drawCard = function () {
        const height = windowHeight();
        const bands = window.planeswalkerPreFrameCanvas;
        const mask = window.planeswalkerTextMask;
        const needsPaper = (height && card.artBounds?.height === height)
          || (/^planeswalker/i.test(card.version) && windowPlacement());
        if (!needsPaper || !bands || !mask?.complete || !mask.naturalWidth) {
          return draw.apply(this, arguments);
        }

        const maskKey = [mask.src, bands.width, bands.height, card.marginX, card.marginY].join('|');
        if (paperMask !== maskKey) {
          paper.width = rules.width = bands.width;
          paper.height = rules.height = bands.height;
          paperCtx.fillStyle = '#fff';
          paperCtx.fillRect(0, 0, paper.width, paper.height);
          paperCtx.globalCompositeOperation = 'destination-in';
          paperCtx.drawImage(mask, scaleX(0), scaleY(0), scaleWidth(1), scaleHeight(1));
          paperMask = maskKey;
        }

        rulesCtx.clearRect(0, 0, rules.width, rules.height);
        rulesCtx.drawImage(paper, 0, 0);
        rulesCtx.drawImage(bands, 0, 0);
        window.planeswalkerPreFrameCanvas = rules;
        try {
          return draw.apply(this, arguments);
        } finally {
          window.planeswalkerPreFrameCanvas = bands;
        }
      };
    })();

    // Maschera in coordinate dell'immagine, così segue zoom, spostamento e rotazione.
    const foregroundLayers = [];
    let stopOverframeEdit;
    window.studioDrawArtForeground = context => foregroundLayers.forEach(draw => draw(context));
    const addOverframe = ({
      artwork = art,
      storage = 'studioOverframe',
      placement = () => ({ x: scaleX(card.artX), y: scaleY(card.artY), angle: card.artRotate, zoom: card.artZoom }),
      enabled = () => true,
      filters = () => $('#grayscale-art')?.checked,
    } = {}) => {
      const row = make('div', 'st-overframe');
      const heading = make('div', 'st-ihead st-ihead-sm');
      const tools = make('div', 'st-overframe-tools');
      const button = (label, className = 'st-link') => {
        const node = make('button', className, tx(label));
        node.type = 'button';
        return node;
      };
      const edit = button('overframe.edit', 'st-small-btn');
      const paint = button('overframe.paint', 'st-chip');
      const erase = button('overframe.erase', 'st-chip');
      const undo = button('overframe.undo');
      const clear = button('overframe.clear');
      const load = button('overframe.file');
      const file = make('input');
      file.type = 'file';
      file.accept = 'image/png';
      file.hidden = true;
      const diameter = make('input', 'st-range');
      diameter.type = 'range';
      diameter.min = '4';
      diameter.max = '100';
      diameter.value = '24';
      const size = make('label', 'st-overframe-size');
      size.append(make('span', null, tx('overframe.size')), diameter);
      heading.append(make('h5', 'input-description', tx('overframe.name')), edit);
      tools.append(paint, erase, undo, clear, size, load, file, make('p', 'st-field-hint', tx('overframe.help')));
      row.append(heading, make('p', 'st-field-hint', tx('overframe.hint')), tools);

      const mask = document.createElement('canvas'), mc = mask.getContext('2d');
      const foreground = document.createElement('canvas'), fc = foreground.getContext('2d');
      let state, source = '', key = '', editing = false, erasing = false, active, undoData = '';
      let dirty = true, loading = false, frame = 0, grayscale = false;
      const artKey = () => {
        if (source !== artwork.src) {
          source = artwork.src;
          key = artworkKey(source);
        }
        return key;
      };
      const hasArt = () => enabled() && artwork.complete && artwork.naturalWidth > 1 && artwork.naturalHeight > 1;
      const controls = () => {
        tools.hidden = !editing;
        edit.disabled = !hasArt() || loading;
        edit.textContent = tx(editing ? 'overframe.done' : 'overframe.edit');
        edit.setAttribute('aria-pressed', String(editing));
        paint.classList.toggle('st-on', !erasing);
        erase.classList.toggle('st-on', erasing);
        paint.setAttribute('aria-pressed', String(!erasing));
        erase.setAttribute('aria-pressed', String(erasing));
        undo.disabled = !undoData || loading;
        clear.disabled = !state?.data || loading;
        if (editing || !stopOverframeEdit) previewCanvas.classList.toggle('st-overframe-editing', editing);
      };
      const resize = () => {
        const ratio = Math.min(1, 1200 / Math.max(artwork.naturalWidth, artwork.naturalHeight));
        mask.width = Math.max(1, Math.round(artwork.naturalWidth * ratio));
        mask.height = Math.max(1, Math.round(artwork.naturalHeight * ratio));
      };
      const refresh = () => {
        const current = card[storage]?.source === artKey() ? card[storage] : null;
        if (current === state || !hasArt()) return;
        state = current;
        undoData = '';
        dirty = true;
        resize();
        loading = !!state?.data;
        if (loading) {
          const saved = state;
          loadArtwork(saved.data).then(image => {
            if (state !== saved || card[storage] !== saved) return;
            mc.drawImage(image, 0, 0, mask.width, mask.height);
            loading = false;
            dirty = true;
            drawCard();
          }).catch(() => {
            if (state !== saved) return;
            loading = false;
            controls();
          });
        }
      };
      const begin = () => {
        if (!hasArt() || loading) return false;
        if (!state || state.source !== artKey()) {
          resize();
          state = { source: artKey(), data: '' };
          card[storage] = state;
        }
        return true;
      };
      const update = () => {
        dirty = true;
        if (!frame) frame = requestAnimationFrame(() => { frame = 0; drawCard(); });
      };
      const commit = () => {
        state.data = mask.toDataURL();
        update();
        controls();
      };
      const finish = () => {
        if (active) {
          const stroke = active;
          active = null;
          if (card === stroke.card && artKey() === stroke.source) commit();
        }
      };
      const setEditing = value => {
        finish();
        if (value) {
          stopOverframeEdit?.();
          stopOverframeEdit = () => setEditing(false);
        } else if (editing) stopOverframeEdit = null;
        editing = value;
        controls();
      };
      const point = e => {
        const rect = previewCanvas.getBoundingClientRect();
        const placementNow = placement();
        const x = (e.clientX - rect.left) / rect.width * cardCanvas.width - placementNow.x;
        const y = (e.clientY - rect.top) / rect.height * cardCanvas.height - placementNow.y;
        const rad = (Number(placementNow.angle) || 0) * Math.PI / 180;
        const zoom = Math.abs(placementNow.zoom) || 1;
        const ms = mask.width / artwork.naturalWidth;
        return {
          x: (x * Math.cos(rad) + y * Math.sin(rad)) / zoom * ms,
          y: (y * Math.cos(rad) - x * Math.sin(rad)) / zoom * ms,
          size: Number(diameter.value) * cardCanvas.width / rect.width / zoom * ms,
        };
      };
      const strokeTo = e => {
        const p = point(e), from = active.point;
        mc.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
        mc.fillStyle = mc.strokeStyle = '#fff';
        mc.lineCap = 'round';
        mc.lineWidth = p.size;
        mc.beginPath();
        if (from) {
          mc.moveTo(from.x, from.y);
          mc.lineTo(p.x, p.y);
          mc.stroke();
        } else {
          mc.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
          mc.fill();
        }
        mc.globalCompositeOperation = 'source-over';
        active.point = p;
        update();
      };
      previewCanvas.addEventListener('pointerdown', e => {
        if (!editing || e.button !== 0 || !begin()) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        undoData = mask.toDataURL();
        active = { pointer: e.pointerId, card, source: artKey() };
        previewCanvas.setPointerCapture(e.pointerId);
        strokeTo(e);
      }, true);
      previewCanvas.addEventListener('pointermove', e => {
        if (active?.pointer === e.pointerId) strokeTo(e);
      }, true);
      for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        previewCanvas.addEventListener(name, e => { if (active?.pointer === e.pointerId) finish(); });
      }
      previewCanvas.addEventListener('mousedown', e => {
        if (!editing) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      }, true);
      edit.onclick = () => setEditing(!editing);
      paint.onclick = () => { erasing = false; controls(); };
      erase.onclick = () => { erasing = true; controls(); };
      clear.onclick = () => {
        if (!begin()) return;
        undoData = mask.toDataURL();
        mc.clearRect(0, 0, mask.width, mask.height);
        commit();
      };
      const placeMask = async data => {
        const target = card, artwork = artKey();
        const image = await loadArtwork(data);
        if (target !== card || artwork !== artKey() || !begin()) return;
        mc.clearRect(0, 0, mask.width, mask.height);
        mc.drawImage(image, 0, 0, mask.width, mask.height);
        commit();
      };
      const maskError = () => notify(tx('overframe.fileError'), 4);
      undo.onclick = () => {
        const data = undoData;
        undoData = '';
        if (data) placeMask(data).catch(maskError);
      };
      load.onclick = () => file.click();
      file.addEventListener('change', () => {
        const input = file.files[0];
        file.value = '';
        if (!input || !begin()) return;
        const reader = new FileReader();
        const target = card, artwork = artKey();
        reader.onload = () => {
          if (target !== card || artwork !== artKey()) return;
          undoData = mask.toDataURL();
          placeMask(reader.result).catch(maskError);
        };
        reader.onerror = maskError;
        reader.readAsDataURL(input);
      });
      tabs.addEventListener('click', () => { if (editing) setEditing(false); }, true);
      document.addEventListener('keydown', e => {
        if (editing && e.key === 'Escape') { e.preventDefault(); setEditing(false); edit.focus(); }
      });
      sections.addEventListener('click', e => {
        if (editing && e.target.closest('.st-imgnav [data-part]:not([data-part="art"])')) setEditing(false);
      });

      foregroundLayers.push(context => {
        if (editing && !hasArt()) setEditing(false);
        refresh();
        controls();
        if (!state || state.source !== artKey() || loading || !(state.data || active) || !hasArt()) return;
        const gray = filters();
        if (dirty || gray !== grayscale) {
          const factor = Math.min(1, 4096 / Math.max(artwork.naturalWidth, artwork.naturalHeight));
          foreground.width = Math.max(1, Math.round(artwork.naturalWidth * factor));
          foreground.height = Math.max(1, Math.round(artwork.naturalHeight * factor));
          fc.filter = gray ? 'grayscale(1)' : 'none';
          fc.drawImage(artwork, 0, 0, foreground.width, foreground.height);
          fc.filter = 'none';
          fc.globalCompositeOperation = 'destination-in';
          fc.drawImage(mask, 0, 0, foreground.width, foreground.height);
          dirty = false;
          grayscale = gray;
        }
        const { x, y, angle, zoom } = placement();
        context.save();
        context.translate(x, y);
        context.rotate((Number(angle) || 0) * Math.PI / 180);
        context.drawImage(foreground, 0, 0, artwork.width * zoom, artwork.height * zoom);
        context.restore();
      });
      controls();
      return row;
    };

    /* Importa: oltre a testo e illustrazione, anche la cornice giusta (colori, corona leggendaria, neve, Nyx, F/C).
       Uso una volta la cornice automatica di Card Conjurer: lo stile scelto in "Automatico" se c'è, altrimenti Regular.
       Non resta accesa, così le cornici cambiate a mano dopo l'importazione non vengono toccate. */
    const printedSets = new Map();
    const printedRules = async print => {
      if (print.printed_text) return print.printed_text;
      if (print.lang !== 'en' || !print.id || !/^[a-z0-9]+$/i.test(print.set || '')) return print.oracle_text;
      const set = print.set.toUpperCase();
      if (!printedSets.has(set)) {
        const pending = fetch('https://mtgjson.com/api/v5/' + set + '.json', { signal: AbortSignal.timeout(4500) })
          .then(async response => {
            if (!response.ok) throw new Error('MTGJSON ' + response.status);
            const { data } = await response.json();
            return new Map(data.cards.filter(c => c.originalText && c.identifiers?.scryfallId)
              .map(c => [c.identifiers.scryfallId, c.originalText]));
          }).catch(() => { printedSets.delete(set); return new Map(); });
        printedSets.set(set, pending);
      }
      return (await printedSets.get(set)).get(print.id) || print.oracle_text;
    };
    /* Divise: Card Conjurer importa una metà sola. Le due metà vanno nelle aree della cornice divisa:
       classica e Fuse hanno la prima metà a sinistra (aree "…2"), Aftermath in alto (aree senza numero). */
    const SPLIT_KINDS = ['split', 'fuse', 'aftermath'];
    const SPLIT_VERSION = /^(split|fuse|aftermath)/i;
    const ITALIC_EXEMPT = ['Boast', 'Cycling', 'Visit', 'Prize', 'To solve', 'Solved'];
    /* Lingua della stampa: per le stampe non inglesi Scryfall dà nome, tipo e testo stampati (printed_*), l'inglese
       resta in name / type_line / oracle_text. Gli import usano sempre quelli stampati, se ci sono. */
    const faceText = f => String((f && (f.printed_text ?? f.oracle_text)) || '');
    const faceName = f => String((f && (f.printed_name || f.name)) || '');
    const faceType = f => String((f && (f.printed_type_line || f.type_line)) || '');
    const splitRules = (face, fuse) => {
      let t = faceText(face);
      // Fuse: la frase della parola chiave sta nella barra in basso, non in ciascuna metà.
      if (fuse) t = t.replace(/\n?[^\n(（]{1,20}\s?[(（][^)）]*[)）]\s*$/, '');
      t = t.replace(/(?:\((?:.*?)\)|[^"\n]+(?= — ))/g, a => ITALIC_EXEMPT.includes(a) ? a : '{i}' + a + '{/i}');
      const curly = typeof curlyQuotes === 'function' ? curlyQuotes : x => x;
      return curly(t).replace(/{Q}/g, '{untap}').replace(/• /g, '• {indent}');
    };
    const splitImport = (printed, kind) => {
      const faces = printed?.card_faces || [];
      if (faces.length !== 2 || !card.text?.title2) return;
      const curly = typeof curlyQuotes === 'function' ? curlyQuotes : x => x;
      const slots = kind === 'aftermath' ? ['', '2'] : ['2', ''];
      // Fuse: la frase della parola chiave (in fondo al testo di ogni metà) va nella barra in basso. Senza, lì
      // resterebbe il testo della carta di prima (per esempio la F/C del retro di una bifronte).
      if (kind === 'fuse' && card.text.reminder) {
        const last = faceText(faces[0]).split(/\r?\n/).pop() || '';
        const m = last.match(/^([^(（]{1,20}?)\s?([(（][^)）]*[)）])\s*$/);
        card.text.reminder.text = m ? m[1].trim() + ' {i}' + m[2] + '{/i}' : 'Fuse {i}(You may cast one or both halves of this card from your hand.){/i}';
      }
      faces.forEach((f, i) => {
        const k = slots[i];
        if (card.text['title' + k]) card.text['title' + k].text = curly(faceName(f));
        if (card.text['mana' + k]) card.text['mana' + k].text = f.mana_cost || '';
        if (card.text['type' + k]) card.text['type' + k].text = faceType(f);
        if (card.text['rules' + k]) card.text['rules' + k].text = splitRules(f, kind === 'fuse');
      });
      if (typeof drawTextBuffer === 'function') drawTextBuffer();
      if (typeof drawCard === 'function') drawCard();
      splitArt(printed, kind).catch(e => console.warn('Studio: illustrazioni della divisa non riuscite', e));
    };
    /* Illustrazioni delle divise. L'"art_crop" di Scryfall cambia da stampa a stampa (a volte una metà, a volte
       tutte e due affiancate): ritaglio invece ciascuna metà dall'immagine intera della carta, dove è già girata
       come in stampa. La metà destra (in alto) diventa l'illustrazione, la sinistra la seconda illustrazione. */
    // Finestre dell'illustrazione [principale, seconda]: divise classiche e Fuse (destra, sinistra) e Aftermath (alto, basso).
    const SPLIT_ART = {
      split: [{ x: 0.158, y: 0.0534, width: 0.3734, height: 0.3886 }, { x: 0.158, y: 0.5096, width: 0.3734, height: 0.3886 }],
      aftermath: [{ x: 0.0773, y: 0.1129, width: 0.8453, height: 0.2219 }, { x: 0.552, y: 0.5629, width: 0.2813, height: 0.3495 }],
    };
    const splitArt = async (printed, kind) => {
      const uris = printed?.image_uris || {};
      const scan = uris.png || uris.large;
      if (!scan) return;
      // Card Conjurer carica la sua illustrazione dopo il testo: aspetto che arrivi, poi la sostituisco.
      const t0 = Date.now();
      const crop = uris.art_crop ? uris.art_crop.split('?')[0] : '';
      while (crop && !art.src.startsWith(crop) && Date.now() - t0 < 9000) await new Promise(r => setTimeout(r, 150));
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise((ok, ko) => { img.onload = ok; img.onerror = ko; img.src = scan; });
      const W = img.naturalWidth, H = img.naturalHeight;
      const [main, second] = SPLIT_ART[kind === 'aftermath' ? 'aftermath' : 'split'];
      const cut = b => {
        const c = document.createElement('canvas');
        // Un margine dentro il riquadro: le scansioni non sono allineate al pixel e porterebbero dentro un filo di cornice.
        const m = 0.012;
        c.width = Math.round((b.width - m * 2) * W); c.height = Math.round((b.height - m * 2) * H);
        c.getContext('2d').drawImage(img, (b.x + m) * W, (b.y + m) * H, c.width, c.height, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', 0.92);
      };
      card.art2Source = cut(second);
      card.art2Rotate = 0;
      card.art2Fit = true;
      if (typeof uploadArt === 'function') uploadArt(cut(main), 'autoFit');
      if (typeof drawCard === 'function') drawCard();
    };
    /* Avventure: nella cornice a libro "rules" è la pagina sinistra (testo dell'avventura) e "rules2" la destra
       (testo della creatura); nome, costo e tipo dell'avventura vanno nelle aree "…2". */
    const adventureImport = printed => {
      const [creature, adventure] = printed?.card_faces || [];
      if (!creature || !adventure || !card.text?.rules2) return;
      const curly = typeof curlyQuotes === 'function' ? curlyQuotes : x => x;
      const set = (k, v) => { if (card.text[k]) card.text[k].text = v; };
      set('title', curly(faceName(creature)));
      set('mana', creature.mana_cost || '');
      set('type', faceType(creature));
      set('rules2', splitRules(creature, false));
      set('title2', curly(faceName(adventure)));
      set('mana2', adventure.mana_cost || '');
      set('type2', faceType(adventure));
      set('rules', splitRules(adventure, false));
      if (creature.power != null) set('pt', creature.power + '/' + creature.toughness);
      if (typeof drawTextBuffer === 'function') drawTextBuffer();
      if (typeof drawCard === 'function') drawCard();
    };
    /* Livellatori: il testo Oracle è "Level up {…} (…)" e poi blocchi "LEVEL 2-6 / 3/3 / abilità".
       Il primo pezzo va nel testo 1, ogni blocco nel suo riquadro (etichetta LEVEL, F/C, testo) come la cornice Levelers. */
    const levelerImport = printed => {
      if (!card.text?.rules2 || !card.text?.level2) return;
      const lines = faceText(printed).split(/\r?\n/);
      const head = [], blocks = [];
      lines.forEach(line => {
        // "LEVEL 2-6" in qualsiasi lingua ("LIVELLO 2-6", "NIVEAU 2-6", "レベル2-6"…): una parola e un intervallo.
        const m = line.match(/^[^\s\d{(（]+\s*(\d+\s*[-–]\s*\d+|\d+\s*\+)\s*$/);
        if (m) { blocks.push({ range: m[1].replace(/\s*[-–]\s*/, '-'), pt: '', rules: [] }); return; }
        const b = blocks[blocks.length - 1];
        if (b && !b.pt && /^[\d*X+-]+\/[\d*X+-]+$/.test(line.trim())) { b.pt = line.trim(); return; }
        (b ? b.rules : head).push(line);
      });
      const rules = t => splitRules({ oracle_text: t.join('\n') }, false);
      const set = (k, v) => { if (card.text[k]) card.text[k].text = v; };
      set('rules', rules(head));
      const size = typeof scaleHeight === 'function' ? scaleHeight(0.0162) : 0;
      [2, 3].forEach((n, i) => {
        const b = blocks[i];
        set('level' + n, b ? 'LEVEL\n{fontsize' + size + '}' + b.range : '');
        set('pt' + n, b ? b.pt : '');
        set('rules' + n, b ? rules(b.rules) : '');
      });
      if (printed?.power != null) set('pt', printed.power + '/' + printed.toughness);
      if (typeof drawTextBuffer === 'function') drawTextBuffer();
      if (typeof drawCard === 'function') drawCard();
    };
    /* Testi dei tipi con cornice apposita. Ognuno riceve la stampa di Scryfall e riempie le aree della sua versione. */
    const setText = (k, v) => { if (card.text?.[k]) card.text[k].text = v; };
    const oracleRules = text => splitRules({ oracle_text: text }, false);
    // Dopo aver riempito le aree, l'editor deve mostrare il testo nuovo dell'area selezionata: Card Conjurer (es. le
    // Stazioni quando spostano le aree) chiama textEdited(), che ricopia l'editor nell'area e cancellerebbe il testo importato.
    const resyncEditor = () => {
      const chip = typeof selectedTextIndex === 'number' ? document.querySelector('#text-options')?.children[selectedTextIndex] : null;
      if (chip && typeof textOptionClicked === 'function') chip.click();
    };
    const redraw = () => { resyncEditor(); if (typeof drawTextBuffer === 'function') drawTextBuffer(); if (typeof drawCard === 'function') drawCard(); };
    // Due parti (creatura + magia): Presagi e Prepare.
    const fillTwoParts = printed => {
      const [creature, spell] = printed?.card_faces || [];
      if (!creature || !spell) return;
      const curly = typeof curlyQuotes === 'function' ? curlyQuotes : x => x;
      setText('title', curly(faceName(creature))); setText('mana', creature.mana_cost || ''); setText('type', faceType(creature));
      setText('rules', oracleRules(faceText(creature)));
      if (creature.power != null) setText('pt', creature.power + '/' + creature.toughness);
      setText('title2', curly(faceName(spell))); setText('mana2', spell.mana_cost || ''); setText('type2', faceType(spell));
      setText('rules2', oracleRules(faceText(spell)));
      redraw();
    };
    const SPECIAL_FILL = {
      // Flip: metà dritta (nome, tipo, testo, F/C) e metà capovolta (… "2").
      flip: printed => {
        const [a, b] = printed?.card_faces || [];
        if (!a || !b) return;
        const curly = typeof curlyQuotes === 'function' ? curlyQuotes : x => x;
        [[a, ''], [b, '2']].forEach(([f, k]) => {
          setText('title' + k, curly(faceName(f)));
          setText('type' + k, faceType(f));
          setText('rules' + k, oracleRules(faceText(f)));
          setText('pt' + k, f.power != null ? f.power + '/' + f.toughness : '');
        });
        setText('mana', a.mana_cost || '');
        redraw();
      },
      // Classi: promemoria e livello 1, poi "{costo}: Level N" e il testo di ogni livello.
      class: printed => {
        const lines = faceText(printed).split(/\r?\n/);
        const levels = [{ head: null, lines: [] }];
        lines.forEach(line => {
          // "{2}{G}: Level 2" in qualsiasi lingua ("Livello 2", "Niveau 2", "レベル2"…): costo, due punti, nome con numero.
          const m = line.match(/^((?:\{[^}]+\})+)\s*[:：]\s*(\S[^:：]{0,20}?\d+)\s*$/);
          if (m) levels.push({ cost: m[1] + ':', name: m[2], lines: [] });
          else levels[levels.length - 1].lines.push(line);
        });
        const first = levels[0].lines;
        const reminder = first.length && /^[(（].*[)）]$/.test(first[0].trim()) ? first.shift() : '';
        setText('level0c', (reminder ? oracleRules(reminder) + '{lns}{bar}{lns}' : '') + oracleRules(first.join('\n')));
        [1, 2, 3].forEach(i => {
          const l = levels[i];
          setText('level' + i + 'a', l ? l.cost : '');
          setText('level' + i + 'b', l ? l.name : '');
          setText('level' + i + 'c', l ? oracleRules(l.lines.join('\n')) : '');
        });
        if (typeof classEdited === 'function') { try { classEdited(); } catch (e) { /* riquadri non pronti */ } }
        redraw();
      },
      // Casi: testo iniziale, "To solve — …" e "Solved — …" separati dalle barre, come nella cornice.
      case: printed => {
        const lines = faceText(printed).split(/\r?\n/);
        // "To solve — …" e "Solved — …" in qualsiasi lingua: le ultime due righe che iniziano con poche parole e un trattino.
        const dashed = lines.map((l, k) => /^[^—–―]{1,30}\s?[—–―]\s?/.test(l) ? k : -1).filter(k => k >= 0);
        const solveAt = dashed.length >= 2 ? dashed[dashed.length - 2] : -1, solvedAt = dashed.length >= 2 ? dashed[dashed.length - 1] : -1;
        if (solveAt < 0 || solvedAt < 0) { setText('case', oracleRules(lines.join('\n'))); redraw(); return; }
        const part = (a, b) => oracleRules(lines.slice(a, b).join('\n'));
        setText('case', part(0, solveAt) + '//{bar}//' + part(solveAt, solvedAt) + '//{bar}//' + part(solvedAt));
        redraw();
      },
      // Prototipi: "Prototype {costo} — F/C (…)" va nel riquadro del prototipo (costo, F/C, promemoria), il resto nel testo.
      prototype: printed => {
        const lines = faceText(printed).split(/\r?\n/);
        // "Prototype {1}{B}{B} — 3/3 (…)" in qualsiasi lingua: parola, costo, trattino, F/C.
        const pattern = /^(\S[^{]*?)\s*((?:\{[^}]+\})+)\s*[—–―-]\s*([\d*X+-]+\/[\d*X+-]+)\s*([(（].*[)）])?/;
        const i = lines.findIndex(l => pattern.test(l));
        if (i < 0) return;
        const pm = lines[i].match(pattern);
        const m = pm && [pm[0], pm[2], pm[3], pm[4]];
        if (m) {
          setText('mana2', m[1]);
          setText('pt2', m[2]);
          setText('rules2', pm[1].trim() + (m[3] ? ' {i}' + m[3] + '{/i}' : ''));
          // Riquadro, F/C e costo del prototipo nel colore del suo costo (Multicolor se più colori).
          const order = window.__studioManaColors?.(m[1]) || [];
          const en = order.length > 1 ? 'Multicolor' : ({ W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green' })[order[0]];
          const symbols = (m[1].match(/\{/g) || []).length;
          // Il riquadro corto contiene due simboli: da tre in su serve quello lungo.
          if (en) window.__studioAddFrames?.([en + ' Prototype Rules', en + ' Prototype P/T', en + ' Prototype Mana Cost (' + (symbols > 2 ? 'Long' : 'Short') + ')']);
        }
        setText('rules', oracleRules(lines.filter((_, k) => k !== i).join('\n')));
        redraw();
      },
      // Mutare: la riga "Mutate {costo} (…)" ha il suo riquadro.
      mutate: printed => {
        const lines = faceText(printed).split(/\r?\n/);
        // "Mutate {3}{G}{G} (…)" in qualsiasi lingua: parola, costo, promemoria tra parentesi.
        const i = lines.findIndex(l => /^\S[^{]*?\s*(?:\{[^}]+\})+\s*[(（]/.test(l));
        if (i < 0) return;
        setText('mutate', oracleRules(lines[i]));
        setText('rules', oracleRules(lines.filter((_, k) => k !== i).join('\n')));
        redraw();
      },
      // Piani: cornice "Planar Frame" con il riquadro del testo adatto alla sua lunghezza (1 = il più alto);
      // i fenomeni tengono la loro.
      planar: printed => {
        if (!/^Plane\b/i.test(printed?.type_line || '')) return;
        const n = faceText(printed).length;
        const size = n > 260 ? 1 : n > 200 ? 2 : n > 150 ? 3 : n > 100 ? 4 : n > 60 ? 5 : 6;
        window.__studioSwapFrames?.(f => /^Planar Frame/.test(f.name), ['Planar Frame (' + size + ')']);
      },
      // Attrazioni: le luci accese della stampa (la 1 è già nella cornice).
      attraction: printed => {
        const lights = (printed?.attraction_lights || []).filter(n => n >= 2 && n <= 6);
        if (lights.length) window.__studioAddFrames?.(lights.map(n => 'Light ' + n));
      },
      // Dungeon: non ha un'illustrazione (l'immagine di Scryfall è la scansione della carta, testo compreso) e Card
      // Conjurer non la cambia: tolgo quella della carta di prima, così resta la pianta pulita.
      dungeon: printed => {
        if (typeof uploadArt === 'function') uploadArt(typeof blank !== 'undefined' && blank.src ? blank.src : '/img/blank.png');
        // Stanze dal testo: "Nome — effetto (Leads to: A, B)"; l'ultima parentesi con i due punti elenca le uscite
        // (in ogni lingua). Le righe senza "—" (es. "You can't enter this dungeon unless…") non sono stanze.
        const rows = faceText(printed).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
        const rooms = [];
        rows.forEach(line => {
          const m = line.match(/^(.+?)\s+[—–-]\s+(.*)$/);
          if (!m) return;
          let effect = m[2], leads = [];
          const l = effect.match(/\s*\(([^():]*):\s*([^()]+)\)\s*$/);
          if (l) { effect = effect.slice(0, l.index).trim(); leads = l[2].split(/\s*,\s*|\s+(?:or|o|ou|oder|oppure)\s+/i).map(x => x.trim()).filter(Boolean); }
          rooms.push({ name: m[1].trim(), effect, leads });
        });
        const norm = v => String(v).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
        rooms.forEach(r => { r.to = r.leads.map(n => rooms.findIndex(x => norm(x.name) === norm(n))).filter(j => j >= 0); delete r.leads; });
        if (rooms.length) window.__studioDungeonBuild?.(rooms);
        // Info in basso: l'import di Card Conjurer si ferma prima di copiarle (la cornice non ha la riga del tipo),
        // quindi restavano quelle della carta di prima. Le metto io, se l'import delle info è acceso.
        // Sulle carte vere non c'è il simbolo dell'espansione.
        if (localStorage.getItem('enableImportCollectorInfo') === 'true' && printed) {
          const put = (id, v) => { const el = document.querySelector(id); if (el) el.value = v; };
          const set = printed.set_type === 'token' && /^t[a-z0-9]{3,}$/i.test(printed.set || '') ? printed.set.slice(1) : (printed.set || '');
          put('#info-number', printed.collector_number || '');
          put('#info-rarity', printed.set_type === 'token' ? 'T' : String(printed.rarity || ' ')[0].toUpperCase());
          put('#info-set', set.toUpperCase());
          put('#info-language', String(printed.lang || '').toUpperCase());
          put('#info-artist', printed.artist || '');
          put('#info-year', String(printed.released_at || '').slice(0, 4));
          if (typeof bottomInfoEdited === 'function') bottomInfoEdited();
        }
        if (typeof uploadSetSymbol === 'function' && typeof blank !== 'undefined') uploadSetSymbol(blank.src, 'resetSetSymbol');
      },
      // Presagi e Prepare: creatura (aree senza numero) e magia nel riquadro a sinistra (aree "…2").
      omen: printed => fillTwoParts(printed),
      prepare: printed => fillTwoParts(printed),
      // Stanze: porta sinistra (aree senza numero) e destra ("…2"); la frase comune delle porte va nel promemoria.
      room: printed => {
        const [a, b] = printed?.card_faces || [];
        if (!a || !b) return;
        const curly = typeof curlyQuotes === 'function' ? curlyQuotes : x => x;
        const split = f => { const lines = faceText(f).split(/\r?\n/); const last = lines[lines.length - 1] || ''; const isRem = /^[(（].*[)）]$/.test(last.trim()); return { body: (isRem ? lines.slice(0, -1) : lines).join('\n'), rem: isRem ? last.trim() : '' }; };
        const pa = split(a), pb = split(b);
        [[a, pa, ''], [b, pb, '2']].forEach(([f, p, k]) => {
          setText('title' + k, curly(faceName(f)));
          setText('mana' + k, f.mana_cost || '');
          setText('type' + k, faceType(f));
          setText('rules' + k, oracleRules(p.body));
        });
        setText('reminder', pa.rem ? '{i}' + pa.rem + '{/i}' : '');
        redraw();
      },
      // Stazioni: testo iniziale (con il promemoria) nella prima abilità, poi le soglie "12+ | abilità" nelle altre due,
      // con l'insegna del numero.
      station: printed => {
        const lines = faceText(printed).split(/\r?\n/);
        const parts = [{ badge: '', lines: [] }];
        lines.forEach(line => {
          const m = line.match(/^(\d+\s*\+)\s*\|\s*(.*)$/);
          if (m) parts.push({ badge: m[1].replace(/\s+/g, ''), lines: [m[2]] });
          else parts[parts.length - 1].lines.push(line);
        });
        // Una soglia sola va nell'ultima fascia (quella con la Forza/Costituzione), come sulle carte vere.
        const steps = parts.slice(1);
        const bands = steps.length >= 2 ? [steps[0], { badge: steps[steps.length - 1].badge, lines: steps.slice(1).flatMap(p => p.lines) }] : [null, steps[0] || null];
        setText('ability0', oracleRules(parts[0].lines.join('\n')));
        bands.forEach((b, i) => setText('ability' + (i + 1), b ? oracleRules(b.lines.join('\n')) : ''));
        if (card.station) {
          card.station.badgeValues = ['', bands[0]?.badge || '', bands[1]?.badge || ''];
          [1, 2].forEach(i => { const el = document.querySelector('#station-badge-value-' + i); if (el) el.value = card.station.badgeValues[i]; });
          if (typeof stationEdited === 'function') { try { stationEdited(); } catch (e) { /* scheda non pronta */ } }
        }
        if (printed?.power != null) setText('pt', printed.power + '/' + printed.toughness);
        if (window.__studioStationLayout) window.__studioStationLayout(true);
        redraw();
      },
      // Emblemi: come sulle stampe moderne il nome senza "Emblem" e nel tipo solo "Emblem" (senza il planeswalker).
      emblem: printed => {
        const curly = typeof curlyQuotes === 'function' ? curlyQuotes : x => x;
        setText('title', curly(faceName(printed).replace(/\s+Emblem$/i, '')));
        setText('type', faceType(printed).replace(/\s+[—-].*$/, ''));
        redraw();
      },
      // Vanguard: modificatori di mano e punti vita; come sulle carte stampate l'abilità in grassetto nel suo
      // riquadro e il testo di colore nel suo (l'import li metteva insieme); "Character" sui Vanguard di carta (PVAN).
      vanguard: printed => {
        const sign = v => v == null ? '+0' : (/^[+-]/.test(String(v)) ? String(v) : '+' + v);
        setText('leftval', sign(printed?.hand_modifier));
        setText('rightval', sign(printed?.life_modifier));
        const rules = oracleRules(faceText(printed));
        setText('rules', rules ? '{bold}' + rules + '{/bold}' : '');
        const flavor = printed?.printed_flavor_text || printed?.flavor_text || '';
        setText('flavor', flavor ? (typeof curlyQuotes === 'function' ? curlyQuotes(flavor) : flavor) : '');
        if (printed?.set === 'pvan') setText('type', 'Character');
        redraw();
      },
    };
    if (typeof window.changeCardIndex === 'function' && !window.changeCardIndex.studio) {
      const origImport = window.changeCardIndex;
      let importSelection = 0;
      let frameImport = Promise.resolve();
      const withFrame = async function () {
        const selection = ++importSelection;
        const picked = () => typeof scryfallCard !== 'undefined' && scryfallCard?.[$('#import-index')?.value];
        const c = picked();
        const importedKind = c ? kindOf(c, printInfo.get(c)?.print || c) : { kind: 'normal', structure: 'single' };
        const wantPw = importedKind.kind === 'pw';
        const rules = wantPw ? printedRules(c) : null;
        // I riquadri del formato devono esistere prima che il motore importi la carta.
        try {
          if (c) {
            const info = printInfo.get(c);
            const printing = info?.print || c;
            const isExtended = (printing.frame_effects || []).includes('extendedart');
            const treatment = isExtended ? 'extended' : printing.border_color === 'borderless' || printing.full_art ? 'borderless' : '';
            const updateFrame = frameImport.then(() => {
              if (selection !== importSelection || picked() !== c) return;
              return window.__studioImportFrame?.({ kind: importedKind.kind, structure: importedKind.structure, treatment, layout: printing.layout, face: info?.index || 0,
                mana: c.mana_cost, colors: c.colors, devoid: printing.keywords?.includes('Devoid'), type: c.type_line, text: c.oracle_text || '',
                halves: (printing.card_faces || []).map(f => f.mana_cost || ''), halfTypes: (printing.card_faces || []).map(f => f.type_line || '') });
            });
            frameImport = updateFrame.catch(() => {});
            await updateFrame;
          }
        } catch (e) { console.warn('Studio: cambio di tipo non riuscito', e); }
        const text = await rules;
        if (selection !== importSelection || picked() !== c) return;
        const pairing = !!(arguments[0] && arguments[0].studioPairing);
        // Una carta importata riparte da capo: l'arte della battaglia va riadattata anche se è la stessa immagine.
        delete card.studioBattleArt;
        const r = origImport.apply(this, arguments);
        // Bifronti: icona, F/C del retro e faccia rimasta da importare. Le altre carte non hanno un retro.
        const printed = (c && printInfo.get(c)?.print) || c;
        if (importedKind.structure === 'dfc' || importedKind.structure === 'modal') {
          await window.__studioDfcImported?.(printed, printInfo.get(c)?.index || 0, pairing);
        }
        else if (!pairing) delete card.studioFaces;
        if (printed?.layout === 'meld') { if (!pairing) window.__studioMeldImported?.(printed); }
        else if (!pairing) delete card.studioMeld;
        if (Array.isArray(c?.keywords) && c.keywords.includes('Devoid')) {
          card.studioImportedDevoid = String((card.text.rules || {}).text || '').split('\n')[0].trim();
        } else {
          delete card.studioImportedDevoid;
        }
        if (wantPw && /^planeswalker/i.test(card.version || '')) window.__studioPwImportRules?.(text);
        if (/^saga/i.test(card.version || '')) window.__studioSagaImport?.(c?.printed_text ?? c?.oracle_text);
        const splitKind = SPLIT_KINDS.includes(importedKind.kind) && SPLIT_VERSION.test(card.version || '');
        if (splitKind) splitImport(printed, importedKind.kind);
        const adventureKind = importedKind.kind === 'adventure' && /^adventure$/i.test(card.version || '');
        if (adventureKind) adventureImport(printed);
        if (importedKind.kind === 'leveler' && /^levelers$/i.test(card.version || '')) levelerImport(printed);
        const specialKind = !!window.__studioSpecialKinds?.[importedKind.kind];
        // La F/C del retro di una bifronte sta nell'area "reminder": importando una carta a una faccia non deve restare.
        if (importedKind.structure === 'single' && !pairing && card.text?.reminder && /^\s*[\d*X+-]+\/[\d*X+-]+\s*$/.test(card.text.reminder.text || '')) card.text.reminder.text = '';
        if (specialKind && SPECIAL_FILL[importedKind.kind]) SPECIAL_FILL[importedKind.kind](printed);
        try {
          const sel = $('#autoFrame');
          // Le divise hanno i colori per metà: la cornice automatica (una sola cornice intera) le rovinerebbe.
          if (splitKind || adventureKind || specialKind || importedKind.kind === 'leveler') throw null;
          if (sel && typeof autoFrame === 'function') {
            const was = sel.value;
            const style = was !== 'false' ? was : (!card.version || /^(m15|planeswalker|borderless)/i.test(card.version) ? 'M15Regular-1' : null);
            if (style) {
              sel.value = style;
              autoFrame();
              if (was === 'false') sel.value = 'false';
            }
          }
        } catch (e) { if (e) console.warn('Studio: cornice automatica non riuscita', e); }
        return r;
      };
      withFrame.studio = true;
      window.changeCardIndex = withFrame;
    }
    if (myCards) {
      // Aprire una carta salvata chiude il pannello: la carta è già lì.
      const loadSel = $('#load-card-options');
      if (loadSel) loadSel.addEventListener('change', () => setTimeout(() => myCards.close(), 150));
      // "Elimina" diventa un link discreto sulla riga del titolo, visibile solo con una carta scelta.
      const del = savedBlock.querySelector('button[onclick^="deleteCard"]');
      // Il titolo giusto è quello subito sopra l'elenco ("Carte salvate"); quello di "Salva carta" non serve qui.
      let savedHead = loadSel && loadSel.previousElementSibling;
      while (savedHead && savedHead.tagName !== 'H5') savedHead = savedHead.previousElementSibling;
      const saveHead = savedHead && savedHead.previousElementSibling && savedHead.previousElementSibling.previousElementSibling;
      if (saveHead && saveHead.tagName === 'H5' && /save your current card/i.test(saveHead.textContent)) saveHead.classList.add('st-gone');
      if (del && savedHead) {
        const row = del.closest('.input-grid');
        del.className = 'st-link-danger';
        del.textContent = tx('open.delete');
        savedHead.classList.add('st-row-head');
        savedHead.append(del);
        if (row && !row.children.length) row.remove();
        const paintDel = () => { const o = loadSel.options[loadSel.selectedIndex]; del.hidden = !o || o.disabled || !loadSel.value; };
        loadSel.addEventListener('change', paintDel);
        new MutationObserver(paintDel).observe(loadSel, { childList: true });
        paintDel();
      }
    }
    const saveBtn = $('.st-side-panel button[onclick^="saveCard"], #creator-menu-import button[onclick^="saveCard"]');
    if (saveBtn) saveBtn.classList.add('st-gone');
    // Etichette sopra i campi delle info in basso (i valori nascondono i segnaposto).
    const infoLabels = { 'info-number': tx('ui.numero'), 'info-rarity': tx('ui.rarita'), 'info-note': tx('ui.nota'), 'info-set': tx('ui.espansione'),
      'info-language': tx('ui.lingua'), 'info-artist': tx('ui.artista'), 'info-year': tx('ui.anno'), 'serial-number': tx('ui.numero'), 'serial-total': tx('ui.su_un_totale_di'),
      'serial-x': 'X', 'serial-y': 'Y', 'serial-scale': tx('ui.scala'), 'art-x': 'X', 'art-y': 'Y', 'art-zoom': tx('ui.scala_2'), 'art-rotate': tx('ui.rotazione'),
      'setSymbol-x': 'X', 'setSymbol-y': 'Y', 'setSymbol-zoom': tx('ui.scala_2'), 'watermark-x': 'X', 'watermark-y': 'Y', 'watermark-zoom': tx('ui.scala_2'),
      'watermark-opacity': tx('ui.opacita') };
    Object.entries(infoLabels).forEach(([id, text]) => {
      const input = document.getElementById(id);
      if (!input || input.closest('.st-lab')) return;
      const wrap = make('label', 'st-lab');
      input.before(wrap);
      wrap.append(make('span', null, text), input);
    });
    // Opzioni dei menu a tendina.
    const optionText = {
      'None selected': 'Nessuna', 'None': 'Nessuno', 'None Selected': 'Nessuna', 'Standard Frames': 'Cornici standard', 'Regular': 'Normali', 'Tokens': 'Pedine',
      'Special Frames': 'Cornici speciali', 'Other Frames': 'Altre cornici', 'Other Games': 'Altri giochi', 'Custom': 'Personalizzate',
      'Actual Image': 'Colori dell\'immagine', 'White': 'Bianco', 'Blue': 'Blu', 'Black': 'Nero', 'Red': 'Rosso', 'Green': 'Verde',
      'Gold': 'Oro', 'Artifact/Colorless': 'Artefatto o incolore', 'Land': 'Terra', 'True White': 'Bianco puro', 'True Black': 'Nero puro', 'Disabled': 'Disattivato',
      'Regular Frames': 'Cornici normali', 'Addons': 'Aggiunte', 'Legend Crowns': 'Corone leggendarie',
      'Floating Legend Crowns': 'Corone leggendarie sospese', 'Inner Crowns': 'Corone interne', 'Nicknames': 'Soprannomi',
      'Holo Stamps': 'Timbri olografici', 'Dark Power/Toughness': 'Forza/Costituzione scura', 'Colored Borders': 'Bordi colorati',
      'Color Identity Pips': 'Indicatori di colore', 'Lands': 'Terre', 'Split Cards': 'Carte divise', 'Fuse Cards': 'Carte fuse',
      'Custom Addons': 'Aggiunte personalizzate', 'Brawl Legend Crowns': 'Corone leggendarie Brawl',
      'Showcase Frames': 'Showcase', 'Promos (Tall Art)': 'Promo (illustrazione alta)', 'Textless/Fullart': 'Senza testo / illustrazione piena',
      'Old/Misc': 'Vecchie e varie', 'Accurate Frames': 'Cornici fedeli', '1/8th Inch Margin': 'Con margine di stampa (1/8")',
    };
    if (CC_TEXTS.optionText) Object.assign(optionText, CC_TEXTS.optionText);
    const fixOptions = sel => [...sel.options].forEach(o => { const to = optionText[o.textContent.trim()]; if (to) o.textContent = to; });
    scope.forEach(root => root.querySelectorAll('select').forEach(sel => { fixOptions(sel); new MutationObserver(() => fixOptions(sel)).observe(sel, { childList: true }); }));
    // Nomi sopra i tre cursori HSL della finestra "Modifica livello".
    [['hue', tx('ui.tonalita')], ['saturation', tx('ui.saturazione')], ['lightness', tx('ui.luminosita')]].forEach(([k, t]) => {
      const r = document.getElementById('frame-editor-hsl-' + k + '-slider');
      if (r) r.before(make('span', 'st-mini', t));
    });
    const maskPicker = $('#mask-picker');
    const maskNames = { 'No Mask': tx('ui.nessuna_maschera'), 'Pinline': tx('ui.filetto'), 'Title': tx('ui.titolo'), 'Type': tx('ui.tipo'), 'Rules': tx('ui.testo'),
      'Frame': tx('ui.cornice'), 'Border': tx('ui.bordo'), 'Right Half': tx('ui.meta_destra'), 'Left Half': tx('ui.meta_sinistra'), 'Middle Third': tx('ui.terzo_centrale') };
    const fixMasks = () => maskPicker.querySelectorAll('.mask-option > p').forEach(p => {
      const to = maskNames[p.textContent];
      if (to) p.textContent = to;
      p.parentElement.classList.toggle('st-nomask', p.textContent === tx('ui.nessuna_maschera'));
    });
    if (maskPicker) { fixMasks(); new MutationObserver(fixMasks).observe(maskPicker, { childList: true }); }
    // "(Selected: White Frame, No Mask)" e "No Mask" sono scritti dal codice originale a ogni clic.
    const picked = $('#selectedPreview');
    const fixPicked = () => {
      const m = /^\(Selected: (.*), (.*)\)$/.exec(picked.textContent.trim());
      if (m) picked.textContent = tx('frame.selected') + frameNameIt(m[1]) + (m[2] === 'No Mask' ? '' : tx('frame.withMask') + (maskNames[m[2]] || m[2]).toLowerCase());
    };
    if (picked) { fixPicked(); new MutationObserver(fixPicked).observe(picked, { childList: true, characterData: true, subtree: true }); }
    // Tabella dei codici in italiano.
    const codes = {
      '{cardname}': tx('ui.inserisce_il_nome_della_carta'), '{-}': tx('ui.inserisce_un_trattino_lungo'),
      '{i}': tx('ui.inizia_il_corsivo'), '{/i}': tx('ui.termina_il_corsivo'), '{bold}': tx('ui.inizia_il_grassetto'), '{/bold}': tx('ui.termina_il_grassetto'),
      '{lns}': tx('ui.va_a_capo_senza_spazio'), '{divider}': tx('ui.va_a_capo_e_disegna'),
      '{flavor}': tx('ui.va_a_capo_disegna_la'), '{oldflavor}': tx('ui.corsivo_con_interlinea_stile_vecchio'),
      '{fontsize#pt}': tx('codes.fontsizePt'), '{fontsize#}': tx('codes.fontsize'),
      '{fontcolor___}': tx('codes.fontcolor'), '{left}': tx('ui.allinea_a_sinistra'), '{center}': tx('ui.allinea_al_centro'),
      '{right}': tx('ui.allinea_a_destra'), '{justify-left}': tx('ui.giustifica_a_sinistra'), '{justify-center}': tx('ui.giustifica_al_centro'),
      '{justify-right}': tx('ui.giustifica_a_destra'), '{permashift#,$}': tx('codes.permashift'),
      '{up#}': tx('codes.up'), '{down#}': tx('codes.down'), '{left#}': tx('codes.left'),
      '{right#}': tx('codes.right'), '{shadow#}': tx('ui.distanza_dell_ombra_usa_shadow0'),
      '{shadowcolor#}': tx('ui.colore_dell_ombra'), '{indent}': tx('ui.rientra_il_resto_del_paragrafo'), '{/indent}': tx('ui.toglie_il_rientro'),
      '{kerning#}': tx('ui.spaziatura_tra_le_lettere'), '{roll___}': tx('ui.carte_con_tiro_di_dado'),
      '{1}, {2}... {20}': tx('ui.mana_generico_da_1_a'), '{w}, {u}, {b}, {r}, {g}': tx('ui.mana_colorato_bianco_blu_nero'),
      '{wu}, {wb}, {ub}... {2w}, {2u}...': tx('ui.mana_ibrido'), '{pw}, {pu}...': tx('codes.phyrexian'), '{wup}, {wbp}, {ubp}...': tx('ui.mana_ibrido_phyrexiano'),
      '{t}, {untap}': tx('ui.tap_e_stap'), '{oldtap}, {originaltap}': tx('ui.vecchi_simboli_di_tap'), '{x}, {y}, {z}': tx('ui.mana_variabile'),
      '{c}': tx('codes.colorless'), '{s}': tx('codes.snow'), '{e}': tx('ui.energia'), '{+1}': tx('ui.icona_di_fedelta_1'), '{planeswalker}': tx('ui.icona_planeswalker'),
      '{chaos}': tx('ui.simbolo_del_caos_planechase'),
    };
    const notes = [tx('codes.colorsNote'), tx('ui.ibrido_e_phyrexiano_funzionano_solo')];
    let noteIndex = 0;
    menu.querySelectorAll('.text-codes').forEach(grid => {
      const cells = [...grid.children];
      for (let i = 0; i + 1 < cells.length; i += 2) {
        const k = cells[i].textContent.trim();
        if (k === 'Code') { cells[i].textContent = tx('ui.codice'); cells[i + 1].textContent = tx('ui.effetto'); cells[i].classList.add('st-th'); cells[i + 1].classList.add('st-th'); }
        else if (k === 'Notes') { cells[i].textContent = tx('ui.nota'); cells[i + 1].textContent = notes[noteIndex++] || cells[i + 1].textContent; }
        else if (codes[k]) cells[i + 1].textContent = codes[k];
      }
      const h = grid.previousElementSibling;
      if (h && h.tagName === 'H5') h.textContent = /Mana/.test(h.textContent) ? tx('ui.simboli_di_mana') : tx('ui.formattazione_del_testo');
    });

    /* --- Interruttori: il titolo sopra diventa l'etichetta, senza ripetizioni --- */
    menu.querySelectorAll('label.checkbox-container').forEach(lab => {
      const h = lab.previousElementSibling;
      if (!h || h.tagName !== 'H5' || h.classList.contains('st-gone') || h.querySelector('.st-help')) return;
      const text = [...lab.childNodes].find(c => c.nodeType === 3 && c.textContent.trim());
      if (!text) return;
      text.textContent = h.textContent.trim() + ' ';
      h.classList.add('st-gone');
    });

    /* --- Scheda Cornice: più ordinata --- */
    const loadVersion = $('#loadFrameVersion');
    const frameMore = sec('frame').querySelector('.st-more-body');
    const autoLabel = autoLoad && autoLoad.closest('label');
    if (loadVersion && frameMore) {
      const grid = loadVersion.closest('.input-grid');
      if (autoLabel && autoLabel.parentNode === frameMore) autoLabel.after(grid); else frameMore.prepend(grid);
    }
    if (maskPicker) maskPicker.before(make('h5', 'input-description st-mask-label', tx('ui.maschera')));
    const addFull = $('#addToFull');
    if (addFull) {
      addFull.closest('.input-grid').classList.add('st-add-row');
      if (picked) addFull.closest('.input-grid').prepend(picked); // la scelta resta letta insieme al pulsante, anche quando la riga è fissa
    }
    const right = $('#addToRightHalf');
    // "Metà destra" va con le altre posizioni (metà sinistra, terzo centrale).
    const otherSpots = $('#addToLeftHalf') && $('#addToLeftHalf').closest('.input-grid');
    if (right && otherSpots) otherSpots.prepend(right);
    // Maschere e altre posizioni vanno in "Altre opzioni": in vista restano cornice e "Aggiungi alla carta".
    if (frameMore) {
      const advanced = make('div', 'readable-background st-frame-advanced');
      const maskLabel = $('#creator-menu-frame h5.st-mask-label');
      if (maskLabel) maskLabel.textContent = tx('ui.maschera_limita_la_cornice_a');
      if (maskLabel && maskPicker) advanced.append(maskLabel, maskPicker);
      const posTitle = $('#creator-menu-frame h5.collapsible');
      const posBody = posTitle && posTitle.nextElementSibling;
      if (posBody) {
        posTitle.classList.add('st-gone');
        advanced.append(make('h5', 'input-description', tx('ui.aggiungi_solo_in_una_parte')), posBody);
      }
      frameMore.prepend(advanced);
    }
    // Cornici e riquadri Forza/Costituzione in due gruppi separati.
    // L'elenco originale resta nascosto: ogni miniatura qui sotto gli inoltra il clic.
    const framePicker = $('#frame-picker');
    if (framePicker) {
      const groupsBox = make('div', 'st-frame-groups');
      framePicker.after(groupsBox);
      framePicker.classList.add('st-hidden-picker');
      const isPT = name => /power\/toughness|^pt\b/i.test(name || '');
      const render = () => {
        const opts = [...framePicker.children].filter(o => o.classList.contains('frame-option'));
        const names = (typeof availableFrames !== 'undefined' && availableFrames) || [];
        const parts = [[tx('ui.cornici'), []], [tx('ui.forza_costituzione'), []]];
        opts.forEach((o, i) => {
          const name = names[i] && names[i].name;
          const p = make('div', 'st-frame-proxy');
          p.title = name || '';
          p.tabIndex = 0;
          p.setAttribute('role', 'button');
          const img = o.querySelector('img');
          if (img) p.append(img.cloneNode());
          p.classList.toggle('selected', o.classList.contains('selected'));
          p.onclick = () => o.click();
          p.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.click(); } };
          p.dataset.i = i;
          parts[isPT(name) ? 1 : 0][1].push(p);
        });
        groupsBox.replaceChildren();
        parts.forEach(([title, items]) => {
          if (!items.length) return;
          if (parts[1][1].length) groupsBox.append(make('div', 'st-frame-group-title', title));
          const grid = make('div', 'st-frame-grid');
          grid.append(...items);
          groupsBox.append(grid);
        });
      };
      const sync = () => {
        const opts = [...framePicker.children];
        groupsBox.querySelectorAll('.st-frame-proxy').forEach(p => { const o = opts[+p.dataset.i]; p.classList.toggle('selected', !!o && o.classList.contains('selected')); });
      };
      render();
      new MutationObserver(muts => { if (muts.some(m => m.type === 'childList')) render(); else sync(); })
        .observe(framePicker, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    const frameUpload = $('#creator-menu-frame .drop-area');
    if (frameUpload) frameUpload.closest('.readable-background').classList.add('st-upload');
    // "Carica una cornice tua" va in Altre opzioni, con la scelta tra Cartella e URL.
    const uploadBlock = frameUpload && frameUpload.closest('.readable-background');
    if (uploadBlock && frameMore) {
      const urlInput = uploadBlock.querySelector('input[type=url]');
      const urlBox = urlInput && urlInput.parentElement;
      const modes = make('div', 'st-seg');
      modes.setAttribute('role', 'tablist');
      const setMode = m => {
        [...modes.children].forEach(b => { const on = b.dataset.mode === m; b.classList.toggle('st-on', on); b.setAttribute('aria-selected', String(on)); });
        frameUpload.hidden = m !== 'folder';
        if (urlBox) urlBox.hidden = m !== 'url';
        try { localStorage.setItem('studio-upload-mode', m); } catch (e) { /* ignora */ }
      };
      [['folder', tx('ui.cartella')], ['url', tx('ui.url')]].forEach(([m, label]) => {
        const b = make('button', 'st-seg-btn', label);
        b.type = 'button';
        b.dataset.mode = m;
        b.setAttribute('role', 'tab');
        b.onclick = () => setMode(m);
        modes.append(b);
      });
      const h = uploadBlock.querySelector('h5.input-description');
      if (h) h.after(modes); else uploadBlock.prepend(modes);
      if (urlInput) urlInput.placeholder = tx('ui.incolla_l_indirizzo_dell_immagine');
      let mode = 'folder';
      try { mode = localStorage.getItem('studio-upload-mode') || mode; } catch (e) { /* ignora */ }
      setMode(mode);
      const adv = frameMore.querySelector('.st-frame-advanced');
      if (adv) adv.after(uploadBlock); else frameMore.prepend(uploadBlock);
    }

    /* --- Scheda Testo: barra per inserire i codici con un clic --- */
    const editor = $('#text-editor');
    if (editor) {
      // Cronologia Annulla/Ripeti, una per ogni area di testo.
      const hist = new Map();
      const histKey = () => (typeof selectedTextIndex !== 'undefined' ? selectedTextIndex : 0);
      const stacks = () => { const k = histKey(); if (!hist.has(k)) hist.set(k, { undo: [], redo: [] }); return hist.get(k); };
      let burst = null;
      const record = (coalesce = false) => {
        const h = stacks();
        if (!(coalesce && burst)) {
          const last = h.undo[h.undo.length - 1];
          if (!last || last.v !== editor.value) h.undo.push({ v: editor.value, s: editor.selectionStart, e: editor.selectionEnd });
          if (h.undo.length > 200) h.undo.shift();
        }
        h.redo.length = 0;
        clearTimeout(burst);
        burst = coalesce ? setTimeout(() => { burst = null; }, 700) : null;
        paintHist();
      };
      const travel = dir => {
        const h = stacks();
        const from = dir < 0 ? h.undo : h.redo, to = dir < 0 ? h.redo : h.undo;
        if (!from.length) return;
        clearTimeout(burst); burst = null;
        to.push({ v: editor.value, s: editor.selectionStart, e: editor.selectionEnd });
        const st = from.pop();
        editor.value = st.v;
        editor.focus();
        editor.setSelectionRange(st.s, st.e);
        fire(editor, 'input');
        paintHist();
      };
      editor.addEventListener('beforeinput', e => { if (e.inputType !== 'historyUndo' && e.inputType !== 'historyRedo') record(/^insertText$|^deleteContent/.test(e.inputType)); });
      editor.addEventListener('keydown', e => {
        if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'z' && e.key.toLowerCase() !== 'y') return;
        e.preventDefault();
        travel(e.key.toLowerCase() === 'y' || e.shiftKey ? 1 : -1);
      });

      const insert = (code, wrap) => {
        record();
        const s0 = editor.selectionStart, s1 = editor.selectionEnd;
        if (wrap && typeof toggleTextTag === 'function') { toggleTextTag(wrap); editor.focus(); paintHist(); return; }
        editor.focus();
        editor.setRangeText(code, s0, s1, 'end');
        fire(editor, 'input');
      };
      const icon = key => { const m = typeof mana !== 'undefined' && mana.get && mana.get(key); return m && m.image ? m.image.src : '/img/manaSymbols/' + key + '.svg'; };
      const tb = make('div', 'st-textbar');
      const btn = (label, title, onClick, cls = '') => {
        const b = make('button', 'st-tb ' + cls);
        b.type = 'button';
        b.title = title;
        b.setAttribute('aria-label', title);
        if (label instanceof Node) b.append(label); else b.textContent = label;
        b.addEventListener('mousedown', e => e.preventDefault()); // il cursore resta nel testo
        b.onclick = onClick;
        return b;
      };
      const manaName = key => { const k = 'tb.mana.' + key, v = tx(k); return v === k ? key.toUpperCase() : v; };
      const manaBtn = key => { const img = make('img'); img.src = icon(key); img.alt = ''; img.loading = 'lazy'; return btn(img, manaName(key) + '  {' + key + '}', () => insert('{' + key + '}'), 'st-tb-mana'); };

      // Menu a tendina della barra.
      let openDD = null;
      const closeDD = () => { if (!openDD) return; openDD.pop.hidden = true; openDD.trig.setAttribute('aria-expanded', 'false'); openDD.trig.classList.remove('st-on'); openDD = null; };
      document.addEventListener('mousedown', e => { if (openDD && !openDD.wrap.contains(e.target)) closeDD(); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && openDD) { const t = openDD.trig; closeDD(); t.focus(); } });
      const dropdown = (label, build, cls = '') => {
        const wrap = make('div', 'st-tb-dd ' + cls);
        const trig = btn('', label, () => {
          if (openDD && openDD.wrap === wrap) { closeDD(); return; }
          closeDD();
          if (!pop.childElementCount) build(pop);
          pop.hidden = false; pop.style.left = ''; pop.style.right = '';
          const r = pop.getBoundingClientRect(), box = tb.getBoundingClientRect();
          if (r.right > box.right) { pop.style.left = 'auto'; pop.style.right = '0'; }
          trig.setAttribute('aria-expanded', 'true'); trig.classList.add('st-on');
          openDD = { wrap, trig, pop };
        }, 'st-tb-trig');
        trig.innerHTML = '<span></span>' + chevron;
        trig.firstChild.textContent = label;
        trig.setAttribute('aria-haspopup', 'true'); trig.setAttribute('aria-expanded', 'false');
        const pop = make('div', 'st-tb-pop');
        pop.hidden = true;
        wrap.append(trig, pop);
        return wrap;
      };
      const item = (label, title, onClick) => { const b = btn(label, title, () => { onClick(); closeDD(); }, 'st-tb-item'); return b; };
      const section = (pop, name, keys) => {
        if (name) pop.append(make('div', 'st-tb-sec', name));
        const g = make('div', 'st-tb-grid');
        keys.forEach(k => g.append(manaBtn(k)));
        pop.append(g);
      };

      const r1 = make('div', 'st-tb-row');
      const histIcon = flip => { const s = make('span'); s.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"' + (flip ? ' style="transform:scaleX(-1)"' : '') + '><path d="M6 3.5 2.5 7 6 10.5M3 7h6.5a4 4 0 0 1 0 8H7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'; return s.firstChild; };
      const undoBtn = btn(histIcon(false), tx('tb.undo'), () => travel(-1), 'st-tb-hist');
      const redoBtn = btn(histIcon(true), tx('tb.redo'), () => travel(1), 'st-tb-hist');
      function paintHist() { const h = stacks(); undoBtn.disabled = !h.undo.length; redoBtn.disabled = !h.redo.length; }
      r1.append(
        btn('C', tx('tb.italic'), () => insert(null, 'i'), 'st-tb-i'),
        btn('G', tx('tb.bold'), () => insert(null, 'bold'), 'st-tb-b'),
        dropdown(tx('tb.style'), pop => {
          [['tb.style.cardname', '{cardname}'], ['tb.style.dash', '{-}'], ['tb.style.flavor', '{flavor}'], ['tb.style.divider', '{divider}'], ['tb.style.lns', '{lns}']]
            .forEach(([k, code]) => pop.append(item(tx(k), code, () => insert(code))));
        }),
        dropdown(tx('tb.keywords'), pop => {
          let withReminder = true;
          try { withReminder = localStorage.getItem('studio-reminder') !== '0'; } catch (e) { /* ignora */ }
          const lab = make('label', 'st-tb-check');
          const cb = make('input'); cb.type = 'checkbox'; cb.checked = withReminder;
          cb.onchange = () => { withReminder = cb.checked; try { localStorage.setItem('studio-reminder', cb.checked ? '1' : '0'); } catch (e) { /* ignora */ } };
          lab.append(cb, document.createTextNode(tx('tb.keywords.reminder')));
          pop.append(lab);
          const list = make('div', 'st-tb-list st-tb-cols');
          // Una parola chiave sta su una riga sua: se il cursore è a metà riga, vado a capo prima.
          const lineStart = () => { const p = editor.selectionStart; return p === 0 || editor.value[p - 1] === '\n' ? '' : '\n'; };
          tx('card.keywords').forEach(([kw, rem]) => list.append(item(kw, rem, () => insert(lineStart() + (withReminder ? kw + ' {i}(' + rem + '){/i}' : kw)))));
          pop.append(list);
        }, 'st-tb-dd-wide'),
        dropdown(tx('tb.phrases'), pop => {
          pop.append(item(tx('card.modal.label'), '', () => insert(tx('card.modal') + '\n• \n• ')));
          tx('card.phrases').forEach(([label, code]) => pop.append(item(label, code, () => insert(code))));
        }),
        make('span', 'st-tb-gap'),
        undoBtn, redoBtn,
      );
      paintHist();
      tb.append(r1);

      const r2 = make('div', 'st-tb-row');
      ['w', 'u', 'b', 'r', 'g', 'c', '1', '2', '3', 'x', 't', 'untap'].forEach(k => r2.append(manaBtn(k)));
      r2.append(dropdown(tx('tb.symbols'), pop => {
        section(pop, tx('tb.symbols.hybrid'), ['wu', 'wb', 'ub', 'ur', 'br', 'bg', 'rg', 'rw', 'gw', 'gu', '2w', '2u', '2b', '2r', '2g']);
        section(pop, tx('tb.symbols.phyrexian'), ['wp', 'up', 'bp', 'rp', 'gp', 'p']);
        section(pop, tx('tb.symbols.other'), ['e', 's']);
        section(pop, tx('tb.symbols.loyalty'), ['+1', '+2', '+3', '+0', '-1', '-2', '-3', '-5', '-7']);
        const allKeys = (typeof mana !== 'undefined' && mana.keys) ? [...mana.keys()] : [];
        if (allKeys.length) {
          const toggle = btn(tx('tb.symbols.all'), tx('tb.symbols.all'), () => { toggle.remove(); section(pop, tx('tb.symbols.all'), allKeys); }, 'st-tb-link');
          pop.append(toggle);
        }
      }, 'st-tb-dd-wide'));
      tb.append(r2);

      const editorLabel = editor.previousElementSibling;
      editor.before(tb);
      if (editorLabel && editorLabel.tagName === 'H5') tb.before(editorLabel);
      // I vecchi pulsanti Corsivo/Grassetto sono nella barra.
      const oldTags = editor.parentElement.querySelector('button[onclick*="toggleTextTag"]');
      if (oldTags) oldTags.closest('.input-grid').classList.add('st-gone');
      // L'elenco dei codici non serve: simboli e formattazione sono nella barra.
      menu.querySelectorAll('.text-codes').forEach(g => { const box = g.closest('.readable-background') || g; box.classList.add('st-gone'); });
      // Cambiando area di testo si aggiornano Annulla/Ripeti.
      new MutationObserver(ms => { if (ms.every(m => tb.contains(m.target))) return; closeDD(); paintHist(); }).observe(menu, { subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    // Campi adatti all'area scelta: riga singola, costo di mana, F/C, testo lungo.
    if (editor && textOptions) {
      const host = editor.closest('.readable-background');
      host.classList.add('st-text-host');
      const pt = make('div', 'st-pt');
      let lastPT = null;
      const mk = (lab, ph) => {
        const l = make('div', 'st-pt-field');
        const i = make('input', 'input');
        i.type = 'text'; i.placeholder = ph; i.setAttribute('aria-label', lab);
        const step = d => {
          const v = i.value.trim();
          const n = /^-?\d+$/.test(v) ? parseInt(v, 10) : (v === '' ? 0 : null);
          if (n === null) return;
          i.value = String(n + d); fire(i, 'input');
        };
        const minus = make('button', 'st-pt-step', '−'); minus.type = 'button'; minus.title = tx('ui.meno_1'); minus.onclick = () => step(-1);
        const plus = make('button', 'st-pt-step', '+'); plus.type = 'button'; plus.title = tx('ui.piu_1'); plus.onclick = () => step(1);
        const box = make('div', 'st-pt-box'); box.append(minus, i, plus);
        l.append(box, make('span', 'st-pt-cap', lab));
        i.addEventListener('focus', () => { lastPT = i; paintPT(); });
        return [l, i];
      };
      const [pl, pi] = mk(tx('ui.forza'), '2');
      const [tl, ti] = mk(tx('ui.costituzione'), '2');
      const paintPT = () => [pl, tl].forEach((l, k) => l.classList.toggle('st-pt-target', (lastPT || pi) === [pi, ti][k]));
      const row = make('div', 'st-pt-row');
      row.append(pl, make('span', 'st-pt-slash', '/'), tl);
      // Valori particolari: vanno nel campo scelto per ultimo (Forza se non ne hai scelto uno).
      const specials = make('div', 'st-pt-specials');
      specials.append(make('span', 'st-pt-specials-lab', tx('ui.valori_speciali')));
      [['*', tx('ui.asterisco_dipende_da_un_abilita')], ['X', 'X'], ['1+*', tx('ui.uno_piu_asterisco')], ['*²', tx('ui.asterisco_al_quadrato')], ['?', tx('ui.punto_di_domanda_un_set')], ['∞', tx('ui.infinito')], ['½', tx('ui.mezzo')]].forEach(([v, t]) => {
        const b = make('button', 'st-chip', v); b.type = 'button'; b.title = t;
        b.onclick = () => { const i = lastPT || pi; i.value = v; fire(i, 'input'); i.focus(); };
        specials.append(b);
      });
      pt.append(row, specials);
      paintPT();
      editor.after(pt);
      const pushPT = () => {
        editor.value = (pi.value || ti.value) ? pi.value + '/' + ti.value : '';
        fire(editor, 'input');
      };
      [pi, ti].forEach(i => i.addEventListener('input', pushPT));
      const kindOf = () => {
        const entries = (typeof card !== 'undefined' && card.text) ? Object.entries(card.text) : [];
        const e = entries[typeof selectedTextIndex !== 'undefined' ? selectedTextIndex : 0];
        if (!e) return 'rich';
        // Il tipo di campo viene dalle proprietà dell'area, non dal nome: i nomi dei pacchetti speciali ingannano
        // ("Prototype Rules" contiene "type" ed era trattato come una riga, senza pulsanti rapidi).
        const key = String(e[0]).toLowerCase(), name = String(e[1].name || '').toLowerCase(), area = e[1];
        if (/^pt\d*$/.test(key) || /power|toughness|p\/t|\bpt\b/.test(name)) return 'pt';
        if (area.manaCost || /^\d+ - cost$/.test(name)) return 'mana';
        if (/^(loyalty|defense)$/.test(key) || /loyalty|defense/.test(name)) return 'short';
        if (/^level[23]$/.test(key) && /^levelers$/i.test(card.version || '')) return 'line';
        if (/^\d+ - name$/.test(name)) return 'line';
        if (key === 'reminder') return 'rich';
        if (area.oneLine) return 'line';
        return 'rich';
      };
      const applyKind = () => {
        const kind = kindOf();
        host.dataset.kind = kind;
        editor.rows = kind === 'rich' ? 6 : 1;
        if (kind === 'pt') {
          const [a = '', b = ''] = editor.value.split('/');
          pi.value = a.trim(); ti.value = b.trim();
        }
        // Etichetta = nome dell'area scelta; il "?" spiega quello che si può fare in quel campo.
        const lab = host.querySelector('h5.input-description');
        const sel = textOptions.querySelector('.text-option.selected');
        const areaName = sel ? sel.textContent.replace(/\s+/g, ' ').trim() : '';
        const curKey = (() => { const e = (typeof card !== 'undefined' && card.text) ? Object.keys(card.text) : []; return e[typeof selectedTextIndex !== 'undefined' ? selectedTextIndex : 0] || ''; })();
        const pwLabel = /^ability\d$/.test(curKey) && /^planeswalker/i.test(card.version || '') ? tx('pw.textOf').replace('{n}', +curKey.slice(-1) + 1)
          : /^ability\d+$/.test(curKey) && window.__studioIsSaga?.() ? (window.__studioSagaLabel?.(+curKey.slice(7)) || '') : '';
        if (lab && lab.firstChild) lab.firstChild.textContent = (pwLabel || areaName || tx('area.label.' + kind)) + ' ';
        const entries = (typeof card !== 'undefined' && card.text) ? Object.entries(card.text) : [];
        const cur = entries[typeof selectedTextIndex !== 'undefined' ? selectedTextIndex : 0];
        const key = cur ? String(cur[0]).toLowerCase() : '';
        const hintKey = 'area.hint.' + (key === 'title' ? 'title' : key === 'type' ? 'type' : key === 'nickname' ? 'nickname' : kind);
        const help = lab && lab.querySelector('.st-help');
        if (help) help.dataset.hint = tx(hintKey);
      };
      editor.addEventListener('keydown', e => {
        if (e.key === 'Enter' && ['line', 'mana', 'short'].includes(host.dataset.kind)) e.preventDefault();
      });
      textOptions.addEventListener('click', () => setTimeout(applyKind, 0));
      new MutationObserver(() => setTimeout(applyKind, 0)).observe(textOptions, { childList: true });
      applyKind();

      /* Soprannome sempre disponibile: al primo clic aggiunge l'area e la barretta sotto il nome. */
      const NICK_BOUNDS = { x: 0.0494, y: 0.0405, width: 0.9014, height: 0.1053 };
      const colorLetter = () => {
        const map = { white: 'W', blue: 'U', black: 'B', red: 'R', green: 'G', multicolored: 'M', gold: 'M', artifact: 'A', colorless: 'A', land: 'L' };
        // Prima il livello del titolo (il colore della barra in alto), poi la cornice di base.
        const titled = card.frames.find(f => !f.studioNickname && (f.masks || []).some(m => m.name === 'Title'));
        const tm = titled && String(titled.name || '').toLowerCase().match(/^(white|blue|black|red|green|multicolored|gold|artifact|colorless|land)\b/);
        if (tm) return map[tm[1]];
        for (let i = card.frames.length - 1; i >= 0; i--) {
          if (card.frames[i].studioNickname) continue;
          const m = String(card.frames[i].name || '').toLowerCase().match(/^(white|blue|black|red|green|multicolored|gold|artifact|colorless|land)\b/);
          if (m) return map[m[1]];
        }
        return 'A';
      };
      const nickLayerIndex = () => card.frames.findIndex(f => f.studioNickname);
      // Barra del vero nome: per le cornici M15 (normali o automatiche), dove la misura combacia.
      let nickBusy = false;
      let nickRemoving = false;
      const ensureNickBar = async () => {
        if (nickBusy || !card.text || !card.text.nickname) return;
        if (!/^m15/i.test(card.version || '') || /nickname/i.test(card.version || '')) return;
        const c = colorLetter();
        const names = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', M: 'Multicolored', A: 'Artifact', L: 'Land' };
        const src = '/img/frames/m15/nickname/m15NicknameTitle' + c + '.png';
        const i = nickLayerIndex();
        if (i === 0 && card.frames[0].src === src) return;
        nickBusy = true;
        try {
          if (i >= 0) { card.frames.splice(i, 1); const el = $('#frame-list').children[i]; if (el) el.remove(); }
          const f = { name: names[c] + ' Title', src, masks: [{ src: '/img/frames/m15/nickname/truenameAddon.svg', name: 'Lower Section' }], bounds: { ...NICK_BOUNDS }, studioNickname: true };
          card.frames.unshift(f);
          await addFrame([], f);
          drawFrames();
        } finally { nickBusy = false; }
      };
      // "Automatico" ricrea tutti i livelli quando cambi il testo: rimetto la barra subito dopo.
      let nickTimer = 0;
      const frameListEl = $('#frame-list');
      if (frameListEl) new MutationObserver(() => { clearTimeout(nickTimer); nickTimer = setTimeout(ensureNickBar, 350); }).observe(frameListEl, { childList: true });
      const nickChip = make('button', 'st-nick-link', tx('ui.soprannome_2'));
      nickChip.type = 'button';
      // Il "+ Soprannome" sta sulla riga del titolo, a destra: il selettore resta compatto.
      const nickHome = textOptions.previousElementSibling && textOptions.previousElementSibling.tagName === 'H5' ? textOptions.previousElementSibling : null;
      if (nickHome) nickHome.classList.add('st-nick-home');
      nickChip.title = tx('ui.aggiunge_un_soprannome_nella_barretta');
      const nickOff = make('button', 'st-small-btn st-nick-off', tx('ui.togli_soprannome'));
      nickOff.type = 'button';
      editor.after(nickOff);
      // Il soprannome si scrive in un campo sotto il Nome: niente link in alto né pulsante "Togli".
      // Scrivendo compare la barretta, svuotando il campo sparisce.
      nickOff.hidden = true;
      const nickWrap = make('div', 'st-nick-field');
      const nickLab = make('label', 'st-nick-label', tx('nick.label'));
      const nickInput = make('input', 'input');
      nickInput.type = 'text';
      nickInput.id = 'st-nick-input';
      nickLab.htmlFor = nickInput.id;
      nickInput.placeholder = tx('nick.placeholder');
      nickWrap.append(nickLab, nickInput);
      editor.after(nickWrap);
      const syncNick = () => {
        const has = !!(card.text && card.text.nickname);
        if (nickChip.parentElement) nickChip.remove();
        nickOff.hidden = true;
        const keys = card.text ? Object.keys(card.text) : [];
        // L'area "Soprannome" non serve nel selettore: si modifica da Nome.
        [...textOptions.children].forEach((o, i) => o.classList.toggle('st-nick-area', keys[i] === 'nickname'));
        const k = keys[selectedTextIndex];
        if (k === 'nickname') { selectKey('title', false); return; }
        nickWrap.hidden = k !== 'title';
        if (document.activeElement !== nickInput) nickInput.value = has ? (card.text.nickname.text || '') : '';
      };
      // Il nome resta nella barra grande in alto; il soprannome va nella barretta sotto.
      const NICK_BOX = { name: 'Nickname', x: 0.14, y: 0.1129, width: 0.72, height: 0.0243, oneLine: true, font: 'mplantini', size: 0.0229, color: 'white', shadowX: 0.0014, shadowY: 0.001, align: 'center' };
      const selectKey = (key, focus) => {
        const i = Object.keys(card.text).indexOf(key);
        const chip = i >= 0 && textOptions.children[i];
        if (chip) chip.click();
        if (focus) editor.focus();
      };
      const addNick = text => {
        window.loadTextOptions({ nickname: { ...NICK_BOX, text } }, false);
        if (card.text.nickname) card.text.nickname.text = text;
      };
      // Senza nessuna cornice la carta resterebbe vuota: metto la cornice di base del colore giusto.
      const ensureBaseFrame = async () => {
        if (card.frames.some(f => !f.studioNickname)) return;
        const names = { W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green', M: 'Multicolored', A: 'Artifact', L: 'Land' };
        const base = availableFrames.find(f => f.name === names[colorLetter()] + ' Frame' && /\/m15\/regular\//.test(f.src || ''));
        if (!base) return;
        const f = JSON.parse(JSON.stringify(base));
        f.masks = [];
        card.frames.push(f);
        await addFrame([], f);
        // addFrame mette il livello in cima all'elenco: lo sposto in fondo come nel modello.
        const list = $('#frame-list');
        if (list && list.firstElementChild) list.append(list.firstElementChild);
        drawFrames();
      };
      nickChip.onclick = async e => {
        e.stopPropagation();
        if (!card.text || !card.text.title) { dialog({ title: tx('ui.soprannome'), message: tx('ui.questa_cornice_non_ha_un') }); return; }
        nickChip.remove();
        addNick('');
        await ensureBaseFrame();
        await ensureNickBar();
        selectKey('nickname', true);
        drawTextBuffer();
        syncNick();
      };
      nickOff.onclick = () => {
        const t = card.text;
        if (!t || !t.nickname) return;
        const next = {};
        Object.entries(t).forEach(([k, v]) => { if (k !== 'nickname') next[k] = v; });
        nickRemoving = true;
        try { window.loadTextOptions(next); } finally { nickRemoving = false; }
        const i = nickLayerIndex();
        if (i >= 0) {
          card.frames.splice(i, 1);
          const el = $('#frame-list') && $('#frame-list').children[i];
          if (el) el.remove();
          drawFrames();
        }
        selectKey('title', false);
        drawTextBuffer();
        syncNick();
      };
      let nickCreating = null;
      nickInput.addEventListener('input', async () => {
        const v = nickInput.value;
        if (card.text && card.text.nickname) { card.text.nickname.text = v; drawTextBuffer(); return; }
        if (!v.trim() || nickCreating) return;
        if (!card.text || !card.text.title) { dialog({ title: tx('nick.label'), message: tx('nick.noTitle') }); return; }
        nickCreating = (async () => {
          addNick(v);
          await ensureBaseFrame();
          await ensureNickBar();
          selectKey('title', false);
          nickInput.focus();
          if (card.text.nickname) card.text.nickname.text = nickInput.value;
          drawTextBuffer();
        })();
        await nickCreating;
        nickCreating = null;
        syncNick();
      });
      // Campo vuoto: la barretta sparisce quando esci dal campo o dopo un attimo di pausa.
      let nickEmptyTimer = 0;
      const dropIfEmpty = () => { clearTimeout(nickEmptyTimer); if (!nickInput.value.trim() && card.text && card.text.nickname && !nickCreating) { nickOff.onclick(); nickInput.value = ''; } };
      nickInput.addEventListener('blur', dropIfEmpty);
      nickInput.addEventListener('input', () => { clearTimeout(nickEmptyTimer); if (!nickInput.value.trim()) nickEmptyTimer = setTimeout(dropIfEmpty, 900); });
      nickInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); nickInput.blur(); } });
      // Quando si ricarica la versione della cornice (anche da "Automatico"), Card Conjurer rimette le aree
      // di testo standard e il soprannome sparisce: lo rimetto con il suo testo e resto sull'area selezionata.
      if (typeof window.loadTextOptions === 'function' && !window.loadTextOptions.studio) {
        const origLoad = window.loadTextOptions;
        const wrapped = function (obj, replace = true) {
          const t = card.text;
          const keep = !nickRemoving && replace && t && t.nickname && obj && obj.title && !obj.nickname;
          const nickText = keep ? t.nickname.text : '';
          const selKey = t ? Object.keys(t)[selectedTextIndex] : null;
          const hadFocus = document.activeElement === editor;
          const out = origLoad.call(this, obj, replace);
          if (keep) {
            origLoad.call(this, { nickname: { ...NICK_BOX, text: nickText } }, false);
            if (card.text.nickname) card.text.nickname.text = nickText;
            setTimeout(ensureNickBar, 0);
          }
          // Card Conjurer torna sempre alla prima area: resto su quella che stavi scrivendo.
          if (selKey && Object.keys(card.text).indexOf(selKey) > 0) selectKey(selKey, hadFocus);
          syncNick();
          return out;
        };
        wrapped.studio = true;
        window.loadTextOptions = wrapped;
      }
      textOptions.addEventListener('click', () => setTimeout(syncNick, 0));
      new MutationObserver(() => setTimeout(syncNick, 0)).observe(textOptions, { childList: true });
      syncNick();
    }
    // Dimensione del carattere: − valore +
    const fs = $('#text-editor-font-size');
    if (fs && !fs.closest('.st-stepper')) {
      const wrap = make('div', 'st-stepper');
      fs.before(wrap);
      const step = d => { fs.value = (parseInt(fs.value, 10) || 0) + d; fire(fs, 'input'); };
      const minus = make('button', 'st-step', '−'); minus.type = 'button'; minus.setAttribute('aria-label', tx('ui.piu_piccolo')); minus.onclick = () => step(-1);
      const plus = make('button', 'st-step', '+'); plus.type = 'button'; plus.setAttribute('aria-label', tx('ui.piu_grande')); plus.onclick = () => step(1);
      wrap.append(minus, fs, plus);
    }

    /* --- Tipo di carta: normale, divisa o fusa, in un clic --- */
    (() => {
      const frameSec = sec('frame');
      const groupSel = $('#selectFrameGroup'), packSel = $('#selectFramePack');
      if (!frameSec || !groupSel || !packSel) return;
      const wait = (test, ms = 8000) => new Promise((ok, ko) => {
        const t0 = Date.now();
        const tick = () => { try { if (test()) return ok(); } catch (e) { /* non ancora */ } if (Date.now() - t0 > ms) return ko(new Error('timeout')); setTimeout(tick, 100); };
        tick();
      });
      const COLORS = [['W', 'White', tx('ui.bianco'), '#f4efd9'], ['U', 'Blue', tx('ui.blu'), '#2f6db5'], ['B', 'Black', tx('ui.nero'), '#2b2a2e'], ['R', 'Red', tx('ui.rosso'), '#c9452f'],
        ['G', 'Green', tx('ui.verde'), '#3c8a4a'], ['M', 'Multicolored', tx('ui.multicolore'), '#d4af37'], ['A', 'Artifact', tx('ui.artefatto'), '#a7a9ad'], ['L', 'Land', tx('ui.terra'), '#9b7b55']];
      const TYPES = [
        { key: 'normal', label: tx('ui.normale'), group: 'Standard-3', pack: 'M15Regular-1', version: /^m15Regular/i, src: '/m15/regular/' },
        { key: 'split', label: tx('ui.divisa'), group: 'Standard-3', pack: 'Split', version: /^split$/i, src: '/m15/split/' },
        { key: 'fuse', label: tx('ui.fusa'), group: 'Standard-3', pack: 'Fuse', version: /^fuse/i, src: '/fuse' },
        { key: 'adventure', label: tx('ui.avventura'), group: 'Standard-3', pack: 'Adventure', version: /^adventure$/i, src: '/adventure/regular/' },
        { key: 'aftermath', label: 'Aftermath', group: 'Standard-3', pack: 'Aftermath', version: /^aftermath/i, src: '/m15/aftermath/' },
        // Planeswalker: un solo pulsante, con il formato (Normale / Alto) scelto sotto.
        { key: 'pw', label: tx('ui.planeswalker'), group: 'Planeswalker', pack: 'PlaneswalkerRegular', version: /^planeswalkerRegular$/i, src: '/planeswalker/regular/' },
        { key: 'pwTall', label: tx('ui.planeswalker'), group: 'Planeswalker', pack: 'PlaneswalkerTall', version: /^planeswalkerTall$/i, src: '/planeswalker/tall/', hidden: true },
        { key: 'pwBorderless', group: 'Planeswalker', pack: 'PlaneswalkerBorderless', version: /^planeswalkerBorderless$/i, src: '/planeswalker/borderless/' },
        { key: 'pwTallBorderless', group: 'Planeswalker', pack: 'PlaneswalkerTallBorderless', version: /^planeswalkerTallBorderless$/i, src: '/planeswalker/tallBorderless/' },
        { key: 'pwExtended', group: 'Planeswalker', pack: 'PlaneswalkerBoxTopper', version: /^planeswalkerExtended$/i, src: '/planeswalker/boxTopper/' },
        { key: 'normalBorderless', group: 'Showcase-5', pack: 'Borderless', version: /^borderless$/i, src: '/m15/borderless/' },
        { key: 'normalExtended', group: 'Showcase-5', pack: 'M15ExtendedArtShort', version: /^m15ExtendedArtShort$/i, src: '/m15/boxTopper/short/' },
        { key: 'normalFullart', group: 'Showcase-5', pack: 'M15ClearTextboxes', version: /^m15ClearTextboxes$/i, src: '/m15/clearTextbox/' },
        { key: 'dfcBorderlessFront', group: 'DFC', pack: 'TransformBorderlessFront', version: /^transformBorderlessFront$/i, src: '/transform/borderless/' },
        { key: 'dfcBorderlessBack', group: 'DFC', pack: 'TransformBorderlessBack', version: /^transformBorderlessBack$/i, src: '/transform/borderless/' },
        { key: 'modalBorderless', group: 'Modal-1', pack: 'ModalBorderless', version: /^modalBorderless$/i, src: '/modal/borderless/' },
        { key: 'saga', label: tx('ui.saga'), group: 'Saga-1', pack: 'SagaRegular', version: /^saga/i, src: '/saga/' },
        { key: 'dfc', label: tx('ui.bifronte'), group: 'DFC', pack: 'M15TransformFront', version: /transform/i, src: '/transform/' },
        { key: 'modal', label: tx('ui.modale'), group: 'Modal-1', pack: 'ModalRegular', version: /^modal/i, src: '/modal/' },
        { key: 'token', label: tx('ui.pedina'), group: 'Token-2', pack: 'TokenRegular-1', version: /^token/i, src: '/token/' },
      ];
      // Tipi con una cornice apposita, raggiunti da Importa e da Cornici (non dalla riga Tipo). src: un pezzo del
      // percorso delle cornici del pacchetto; version: la versione che il pacchetto carica.
      const SPECIAL_KINDS = {
        flip: { group: 'Standard-3', pack: 'Flip', version: /^flip$/i, src: '/m15/flip/' },
        class: { group: 'Standard-3', pack: 'Class', version: /^class$/i, src: '/class/' },
        case: { group: 'Standard-3', pack: 'Case', version: /^case$/i, src: '/class/' },
        prototype: { group: 'Standard-3', pack: 'Prototype', version: /^prototype$/i, src: '/m15/' },
        mutate: { group: 'Standard-3', pack: 'M15Mutate', version: /^m15Mutate$/i, src: '/m15/mutate/' },
        attraction: { group: 'Standard-3', pack: 'Attraction', version: /^attraction$/i, src: '/attraction/' },
        spree: { group: 'Standard-3', pack: 'Spree', version: /^m15Spree$/i, src: '/m15/spree/' },
        conspiracy: { group: 'Standard-3', pack: 'Conspiracy', version: /^conspiracy$/i, src: '/m15/conspiracy/' },
        planar: { group: 'Standard-3', pack: 'Planechase', version: /^planechase$/i, src: '/planechase/' },
        vanguard: { group: 'Standard-3', pack: 'Vanguard', version: { test: v => false }, src: '/vanguard/' },
        // Dungeon: barra del nome scura come sulle carte vere (i dungeon sono incolori, ma la cornice incolore è chiara).
        dungeon: { group: 'Standard-3', pack: 'Dungeon', version: /^dungeon$/i, src: '/dungeon/', color: 'B', under: 'Floor' },
        // Emblemi: l'illustrazione si vede nella finestra a forma di simbolo planeswalker, più larga che alta.
        emblem: { group: 'Token-2', pack: 'Emblem', version: /^emblem$/i, src: '/token/emblem/', artBounds: { x: 0.08, y: 0.1, width: 0.84, height: 0.6 } },
        omen: { group: 'Standard-3', pack: 'Omen', version: /^omen$/i, src: '/omen/', second: 'Omen' },
        prepare: { group: 'Standard-3', pack: 'Prepare', version: /^prepare$/i, src: '/prepare/', second: 'Prepare Spell' },
        room: { group: 'Standard-3', pack: 'Room', version: /^room$/i, src: '/m15/room/', second: 'Right Half' },
        // Stazioni: senza bordo (pianeti, Hearthhull…) col pacchetto apposito; i pianeti sono terre, con la cornice terra.
        // artBounds: il pacchetto arriva quasi in fondo (sotto il riquadro trasparente) e il ritaglio di Scryfall
        // veniva ingrandito 5 volte; l'illustrazione delle stampe sta nella finestra, come sulle carte normali.
        station: { group: 'Standard-3', pack: 'StationRegular', version: /^stationRegular$/i, src: '/station/', land: true,
          artBounds: { x: 0.0767, y: 0.1129, width: 0.8476, height: 0.4429 },
          borderless: { pack: 'StationBorderless', version: /^stationBorderless$/i, src: '/m15/borderless/m15GenericShowcase', artBounds: null } },
      };
      window.__studioSpecialKinds = SPECIAL_KINDS;
      // Aggiunge sopra alle altre le cornici del pacchetto con questi nomi (immagini intere, senza maschere).
      window.__studioAddFrames = async names => {
        for (const n of names) {
          const f = availableFrames.find(x => x.name === n);
          if (f) await put({ ...JSON.parse(JSON.stringify(f)), masks: [] });
        }
        drawFrames();
      };
      window.__studioManaColors = m => manaColors(String(m || '').toUpperCase());
      // Toglie le cornici del pacchetto che corrispondono al test e mette quelle con questi nomi.
      window.__studioSwapFrames = async (test, names) => {
        const keep = card.frames.filter(f => !test(f));
        clearFrames();
        for (const f of keep.slice().reverse()) await put(f);
        await window.__studioAddFrames(names);
      };
      // Gruppi di cornici adatti a ogni tipo di carta: il menu dei gruppi mostra solo questi.
      const NORMAL_GROUPS = ['Standard-3', 'Showcase-5', 'UniversesBeyond', 'Promo-2', 'Textless-4', 'Custom', 'Misc-2', 'Accurate', 'Margin'];
      const GROUPS_FOR = { normal: NORMAL_GROUPS, split: ['Standard-3'], fuse: ['Standard-3'], pw: ['Planeswalker'], pwTall: ['Planeswalker'],
        saga: ['Saga-1'], dfc: ['DFC'], modal: ['Modal-1'], token: ['Token-2'] };
      const filterGroups = () => {
        const allowed = GROUPS_FOR[family(typeNow())] || NORMAL_GROUPS;
        const opts = [...groupSel.options];
        opts.forEach(o => { if (!o.disabled) o.hidden = !allowed.includes(o.value); });
        // Titoli di sezione ("Cornici speciali"...) nascosti se sotto non resta niente.
        opts.forEach((o, i) => {
          if (!o.disabled) return;
          let j = i + 1, any = false;
          while (j < opts.length && !opts[j].disabled) { if (!opts[j].hidden) any = true; j++; }
          o.hidden = !any;
        });
        // Un solo gruppo possibile (Planeswalker, Saga...): il menu dei gruppi non serve, resta quello dei pacchetti.
        const visible = opts.filter(o => !o.disabled && !o.hidden).length;
        const gBtn = groupSel.nextElementSibling;
        if (gBtn && gBtn.classList.contains('st-select')) gBtn.hidden = visible <= 1;
        const gField = groupSel.closest('.st-pack-field');
        if (gField) gField.hidden = visible <= 1;
      };
      new MutationObserver(() => filterGroups()).observe(packSel, { childList: true });
      // Card Conjurer carica il primo gruppo prima che Studio aggiunga ?v= ai percorsi: il browser può usare una copia
      // vecchia dell'elenco dei pacchetti (senza quelli aggiunti a mano, es. Presagi e Stanze). Lo ricarico una volta,
      // con "Carica la versione in automatico" spento per un attimo, così la carta aperta non cambia.
      // Spegnere per un attimo "Carica la versione in automatico": più richieste possono sovrapporsi, il valore
      // originale si salva alla prima e si rimette all'ultima.
      let autoHold = 0, autoOrig = null;
      const holdAuto = () => { if (autoHold++ === 0) autoOrig = localStorage.getItem('autoLoadFrameVersion'); localStorage.setItem('autoLoadFrameVersion', 'false'); };
      const releaseAuto = () => { if (autoHold === 0 || --autoHold > 0) return; if (autoOrig === null) localStorage.removeItem('autoLoadFrameVersion'); else localStorage.setItem('autoLoadFrameVersion', autoOrig); };
      window.__studioHoldAuto = holdAuto; window.__studioReleaseAuto = releaseAuto;
      (() => {
        holdAuto();
        let done = false;
        const restore = () => { if (!done) { done = true; releaseAuto(); } };
        window.__studioPackLoaded = '';
        try { loadScript('/js/frames/group' + groupSel.value + '.js'); } catch (e) { restore(); return; }
        wait(() => window.__studioPackLoaded, 8000).then(restore, restore);
      })();

      /* Cornici e Aggiunte: due menu al posto di quello dei pacchetti; guidano entrambi il menu originale (#selectFramePack).
         "Aggiunte" = i pacchetti sotto le intestazioni Addons / Custom Addons (corone, timbri, soprannomi…): non toccano i testi.
         Una cornice particolare scelta da "Cornici" (Avventura, Flip, Livellatori, Classi…) carica la sua versione, cioè
         le aree di testo giuste, e mette la cornice del colore attuale: così il menu Tipo di carta resta corto. */
      const ADDON_HEAD = /^(Addons|Custom Addons|Aggiunte|Aggiunte personalizzate)$/i;
      const SPECIAL_PACKS = ['Case', 'Prototype', 'PrototypeExtended', 'Attraction', 'Class', 'M15Mutate', 'Flip', 'Levelers', 'Spree',
        'Conspiracy', 'Planechase', 'Vanguard', 'Dungeon', 'Emblem', 'Omen', 'Prepare', 'Room', 'StationRegular', 'StationBorderless'];
      const framesSel = make('select', 'input'); framesSel.id = 'st-frames-pack';
      const addonSel = make('select', 'input'); addonSel.id = 'st-addon-pack';
      const addonPacks = new Set();
      const field = (key, ...nodes) => { const f = make('div', 'st-pack-field'); f.append(make('span', 'st-field-label', tx(key)), ...nodes); return f; };
      const packGrid = groupSel.parentElement;
      const gBtn0 = groupSel.nextElementSibling, pBtn0 = packSel.nextElementSibling;
      const groupField = field('frames.group', groupSel, ...(gBtn0?.classList.contains('st-select') ? [gBtn0] : []));
      const framesField = field('frames.packs', framesSel);
      const addonField = field('frames.addons', addonSel);
      // Il menu originale resta (Card Conjurer lo legge), nascosto dentro "Cornici".
      framesField.append(packSel, ...(pBtn0?.classList.contains('st-select') ? [pBtn0] : []));
      if (pBtn0?.classList.contains('st-select')) pBtn0.hidden = true;
      packGrid.prepend(groupField, framesField, addonField);
      packGrid.classList.add('st-pack-grid');
      enhanceSelect(framesSel);
      enhanceSelect(addonSel);
      const syncPacks = () => {
        const v = packSel.value;
        if (addonPacks.has(v)) addonSel.value = v;
        else { framesSel.value = v; addonSel.value = ''; }
      };
      const rebuildPacks = () => {
        addonPacks.clear();
        const frames = [], addons = [];
        let inAddons = false;
        [...packSel.options].forEach(o => {
          const head = o.disabled && !o.hasAttribute('value');
          if (head) inAddons = ADDON_HEAD.test(o.textContent.trim());
          const copy = o.cloneNode(true);
          copy.hidden = o.hidden;
          if (inAddons) { if (!head) addonPacks.add(o.value); addons.push(copy); } else frames.push(copy);
        });
        const ph = make('option', null, tx('frames.addonPick'));
        ph.value = ''; ph.disabled = true; ph.hidden = true;
        framesSel.replaceChildren(...frames);
        addonSel.replaceChildren(ph, ...addons);
        addonField.hidden = !addonPacks.size;
        syncPacks();
      };
      let packTimer = 0;
      new MutationObserver(() => { clearTimeout(packTimer); packTimer = setTimeout(rebuildPacks, 0); })
        .observe(packSel, { childList: true, subtree: true, characterData: true });
      packSel.addEventListener('change', syncPacks);
      rebuildPacks();
      const choosePack = async v => {
        const t = TYPES.find(x => x.pack === v) || (SPECIAL_PACKS.includes(v) ? { key: 'pack:' + v, pack: v, version: { test: () => false }, src: '' } : null);
        const before = $('#loadFrameVersion').onclick;
        packSel.value = v;
        fire(packSel, 'change');
        // Cornice normale o di stile (Showcase, Snow…): cambia solo l'elenco delle cornici.
        if (!t || t.version.test(card.version || '')) return;
        await wait(() => $('#loadFrameVersion').onclick !== before && availableFrames.length).catch(() => {});
        await switchTo({ ...t, group: groupSel.value, pack: v }, false, undefined, card.frames.length ? currentColor() : 'W');
        // Avventura: anche la targhetta F/C, se la carta ha forza e costituzione.
        if (typeNow() === 'adventure' && String(card.text?.pt?.text || '').trim()) await adventureExtras(currentColor(), null, true);
        // Livellatori: le tre targhette F/C (un'immagine sola) del colore della cornice.
        if (/^levelers$/i.test(card.version || '')) await levelerPt(currentColor());
        // Livello sotto la cornice anche quando la si sceglie a mano (Dungeon: pavimento di pietra), come all'import.
        const sk = Object.values(SPECIAL_KINDS).find(k => k.pack === v && k.under);
        if (sk && !card.frames.some(f => f.name === sk.under)) {
          const base = availableFrames.find(f => f.name === sk.under);
          if (base) {
            const f = JSON.parse(JSON.stringify(base)); f.masks = [];
            card.frames.push(f);
            await addFrame([], f);
            const list = $('#frame-list');
            if (list && list.firstElementChild) list.append(list.firstElementChild);
            drawFrames();
          }
        }
        syncPacks();
        paint();
      };
      framesSel.addEventListener('change', () => choosePack(framesSel.value));
      // Dopo un caricamento Card Conjurer riapre il suo pacchetto di partenza: rimetto quello della carta
      // (solo l'elenco delle cornici; la carta non cambia), così il menu Cornici dice cosa sta usando.
      const SPECIAL_BY_VERSION = { flip: 'Flip', levelers: 'Levelers', case: 'Case', class: 'Class', prototype: 'Prototype', prototypeExtended: 'PrototypeExtended',
        attraction: 'Attraction', m15Mutate: 'M15Mutate', m15Spree: 'Spree', conspiracy: 'Conspiracy',
        planechase: 'Planechase', dungeon: 'Dungeon', vanguard: 'Vanguard', emblem: ['Token-2', 'Emblem'],
        omen: 'Omen', prepare: 'Prepare', room: 'Room', stationRegular: 'StationRegular', stationBorderless: 'StationBorderless',
        tokenTextless: ['Token-2', 'TokenTextless-1'] };
      const showCardPack = async () => {
        if (card.studioFaces || card.studioMeld || !card.version) return;
        const t = TYPES.find(x => x.key !== 'normal' && !x.hidden && x.version.test(card.version)) || TYPES.find(x => x.version.test(card.version) && x.key !== 'normal');
        const sp = SPECIAL_BY_VERSION[card.version];
        // La versione esatta prima del tipo: una pedina "tokenTextless" non è la pedina normale di TYPES (/^token/).
        const want = sp ? (Array.isArray(sp) ? { group: sp[0], pack: sp[1] } : { group: 'Standard-3', pack: sp }) : t ? { group: t.group, pack: t.pack } : null;
        if (!want || packSel.value === want.pack) return;
        // Con "Carica la versione in automatico" acceso, Card Conjurer ricaricherebbe la versione e sposterebbe i testi:
        // per questo cambio di solo elenco lo spengo e poi lo rimetto com'era.
        window.__studioHoldAuto();
        try {
          if (groupSel.value !== want.group) { groupSel.value = want.group; fire(groupSel, 'change'); await wait(() => [...packSel.options].some(o => o.value === want.pack)); }
          const before = $('#loadFrameVersion').onclick;
          packSel.value = want.pack;
          fire(packSel, 'change');
          await wait(() => $('#loadFrameVersion').onclick !== before).catch(() => {});
          syncPacks();
        } catch (e) { /* elenco non pronto: resta quello di partenza */ }
        finally { window.__studioReleaseAuto(); }
      };
      document.addEventListener('studio-restored', () => setTimeout(showCardPack, 300));
      addonSel.addEventListener('change', () => { if (!addonSel.value) return; packSel.value = addonSel.value; fire(packSel, 'change'); });
      const isPw = k => k.startsWith('pw');
      const family = k => isPw(k) ? 'pw' : k.replace(/(?:Borderless(?:Front|Back)?|Extended|Fullart)$/, '');
      const currentColor = () => {
        for (let i = card.frames.length - 1; i >= 0; i--) {
          const n = String(card.frames[i].name || '');
          const c = COLORS.find(([, en]) => n.startsWith(en));
          if (c) return c[0];
        }
        return 'W';
      };
      const frameFor = (letter, mask, face) => {
        const en = COLORS.find(c => c[0] === letter)[1];
        const name = en + ' Frame';
        const side = face === 1 ? ' (Back)' : ' (Front)';
        const base = availableFrames.find(f => f.name === name + side)
          || availableFrames.find(f => f.name === name) || availableFrames.find(f => f.name.startsWith(name))
          // Incolore: alcuni pacchetti (Dungeon) non hanno "Artifact Frame" ma "Colorless Frame".
          || (letter === 'A' ? availableFrames.find(f => f.name === 'Colorless Frame') : null) || availableFrames[0];
        const f = JSON.parse(JSON.stringify(base));
        f.masks = mask ? (base.masks || []).filter(m => m.name === mask).map(m => ({ src: m.src, name: m.name })) : [];
        if (mask) f.studioHalf = mask;
        return f;
      };
      const put = async f => { card.frames.unshift(f); await addFrame([], f); };
      const clearFrames = () => { card.frames.length = 0; const list = $('#frame-list'); if (list) list.replaceChildren(); drawFrames(); };

      // Due righe: la Struttura (una faccia, bifronte, modale, fusione) e il Tipo della faccia o parte visibile.
      const box = make('div', 'readable-background st-cardtype');
      const segStruct = make('div', 'st-seg st-struct');
      const typeTitle = make('h5', 'input-description st-type-title', tx('type.title'));
      const seg = make('div', 'st-seg');
      const halves = make('div', 'st-halves');
      let paintHalves = () => {}; // assegnata più sotto, con il selettore del formato
      box.append(make('h5', 'input-description', tx('struct.title')), segStruct, typeTitle, seg, halves);
      const typeNow = () => (TYPES.find(t => t.version.test(card.version || '') && t.key !== 'normal') || {}).key || 'normal';
      const paint = () => {
        const k = typeNow();
        // Saga o battaglia come faccia di una bifronte: il tipo di carta resta Bifronte.
        const structure = structureNow(), kind = kindNow();
        const fam = structure === 'single' ? (kind === 'split' ? 'split' : family(k)) : structure;
        [...segStruct.children].forEach(b => b.classList.toggle('st-on', b.dataset.key === structure));
        const back = structure !== 'single' && structure !== 'meld' && (card.studioFaces ? card.studioFaces.side : faceSide()) === 1;
        // Cornice particolare scelta da "Cornici" (Flip, Livellatori…): nessuna voce di Tipo accesa, non è "Normale".
        const outside = kind === 'normal' && !TYPES.some(t => t.version.test(card.version || '')) && !!card.version;
        [...seg.children].forEach(b => {
          b.classList.toggle('st-on', b.dataset.key === kind && !outside);
          // La battaglia esiste solo come fronte di una bifronte: compare solo lì (richiesta di Gian), non per le carte a una faccia.
          b.hidden = b.dataset.key === 'battle' && (back || structure !== 'dfc');
        });
        typeTitle.textContent = tx(structure === 'meld' ? 'meld.kind' : structure === 'single' ? 'type.title' : back ? 'faces.kindBack' : 'faces.kindFront');
        halves.hidden = !['split', 'fuse', 'aftermath'].includes(k);
        if (!halves.hidden) paintHalves(k);
        const ar = box.querySelector('.st-auto-row'); if (ar) ar.hidden = !(structure === 'single' && (fam === 'normal' || isPw(k)));
        pwFormat.hidden = !isPw(k) || k === 'pwExtended';
        normalStyle.hidden = !(structure === 'single' && fam === 'normal' && TYPES.some(t => t.key === k && t.version.test(card.version || '')));
        [...normalStyleSeg.children].forEach(b => b.classList.toggle('st-on', b.dataset.key === k));
        if (window.__studioFaces) {
          paintFaces();
          if (newStyleFace() && card.frames.some(f => f.studioFaceIcon)) { removeFrames(f => f.studioFaceIcon); drawFrames(); }
          raiseFaceLayers();
          // Il nome dipende dal cerchio dell'icona: se cambia la cornice, lo riscrivo.
          const circle = window.__studioFaceCircle?.();
          if (circle !== lastCircle) {
            // Torna una cornice con il cerchio (per esempio dopo una "New"): rimetto il triangolo, se manca un'icona.
            if (circle && lastCircle === false && !card.frames.some(f => f.studioFaceIcon)) {
              put({ name: tx('faces.icon'), src: '/img/frames/m15/transform/icons/' + (faceSide() ? 'downArrow.png' : 'default.png'),
                bounds: faceKind() === 'pwTransform' ? { ...ICON_BOUNDS, y: 0.0377 } : { ...ICON_BOUNDS }, masks: [], studioFaceIcon: true }).then(() => drawFrames());
            }
            lastCircle = circle;
            if (typeof drawTextBuffer === 'function') drawTextBuffer();
          }
        }
        filterGroups();
        [...pwFormatSeg.children].forEach(b => b.classList.toggle('st-on', (b.dataset.key === 'pwTall') === k.includes('Tall')));
        halves.querySelectorAll('.st-swatch').forEach(sw => {
          const on = card.frames.find(f => f.studioHalf === sw.dataset.half);
          sw.classList.toggle('st-on', !!on && on.name.startsWith(COLORS.find(c => c[0] === sw.dataset.c)[1]));
        });
      };
      const setHalf = async (mask, letter) => {
        if (!availableFrames.some(f => /\/split\/|fuse|\/aftermath\//.test(f.src || ''))) return;
        const i = card.frames.findIndex(f => f.studioHalf === mask);
        if (i >= 0) { card.frames.splice(i, 1); const el = $('#frame-list').children[i]; if (el) el.remove(); }
        await put(frameFor(letter, mask));
        drawFrames();
        paint();
      };
      // Avventura: pagina sinistra del colore dell'avventura (maschera "Rules (Left)") e targhetta F/C.
      const adventureExtras = async (creature, adventure, hasPt) => {
        if (!availableFrames.some(f => (f.src || '').includes('/adventure/'))) return;
        if (adventure && adventure !== creature) {
          const left = frameFor(adventure, 'Rules (Left)');
          left.studioAdventurePage = true;
          await put(left);
        }
        if (hasPt) {
          const en = COLORS.find(c => c[0] === (creature === 'L' ? 'A' : creature))[1];
          const pt = availableFrames.find(f => f.name === en + ' Power/Toughness');
          if (pt) await put({ ...JSON.parse(JSON.stringify(pt)), masks: [] });
        }
        drawFrames();
      };
      window.__studioAdventureExtras = adventureExtras;
      /* Cornici che seguono il costo scritto a mano (come all'import): pezzi colorati del prototipo (costo del
         prototipo), pagina sinistra dell'avventura (costo dell'avventura), metà delle divise (i due costi). */
      const costLetter = m => { const o = manaColors(String(m || '').toUpperCase()); return o.length > 1 ? 'M' : (o[0] || 'A'); };
      let followTimer = 0;
      const followCost = async key => {
        const v = card.version || '';
        const cost = card.text?.[key]?.text || '';
        if (/^prototype/i.test(v) && key === 'mana2') {
          const order = manaColors(String(cost).toUpperCase());
          const en = order.length > 1 ? 'Multicolor' : ({ W: 'White', U: 'Blue', B: 'Black', R: 'Red', G: 'Green' })[order[0]];
          const symbols = (String(cost).match(/\{/g) || []).length;
          const names = en ? [en + ' Prototype Rules', en + ' Prototype P/T', en + ' Prototype Mana Cost (' + (symbols > 2 ? 'Long' : 'Short') + ')'] : [];
          await window.__studioSwapFrames(f => / Prototype (Rules|P\/T|Mana Cost)/.test(f.name), names);
        } else if (/^(adventure|omen|prepare|room)$/i.test(v) && key === 'mana2') {
          const mask = { adventure: 'Rules (Left)', omen: 'Omen', prepare: 'Prepare Spell', room: 'Right Half' }[v.toLowerCase()];
          const letter = costLetter(cost), base = currentColor();
          const keep = card.frames.filter(f => !f.studioAdventurePage);
          if (keep.length !== card.frames.length) { clearFrames(); for (const f of keep.slice().reverse()) await put(f); }
          if (cost && letter !== base) { const part = frameFor(letter, mask); part.studioAdventurePage = true; await put(part); }
          drawFrames();
        } else if (key === 'pt') {
          // F/C della carta: la targhetta compare quando la scrivi e sparisce quando la cancelli, del colore della cornice.
          const isPt = f => / (Power\/Toughness|PT)$/.test(f.name || '') && !/Prototype/.test(f.name || '');
          const has = card.frames.some(isPt);
          if (String(cost).trim() && !has) {
            const c = currentColor(), en = COLORS.find(x => x[0] === (c === 'L' ? 'A' : c))?.[1] || 'Artifact';
            const pt = availableFrames.find(f => f.name === en + ' Power/Toughness') || availableFrames.find(f => f.name === en + ' PT');
            if (pt) { await put({ ...JSON.parse(JSON.stringify(pt)), masks: [] }); drawFrames(); }
          } else if (!String(cost).trim() && has) {
            await window.__studioSwapFrames(isPt, []);
          }
        } else if (/^(split|fuse|aftermath)/i.test(v) && (key === 'mana' || key === 'mana2') && cost) {
          // Classica e Fuse: "mana" è la metà destra (Top Half); Aftermath: "mana" è quella in alto (Top Half).
          await setHalf(key === 'mana' ? 'Top Half' : 'Bottom Half', costLetter(cost));
        }
      };
      if (typeof window.textEdited === 'function' && !window.textEdited.followCost) {
        const edited = window.textEdited;
        const wrapped = function () {
          const r = edited.apply(this, arguments);
          const key = card.text ? Object.keys(card.text)[typeof selectedTextIndex !== 'undefined' ? selectedTextIndex : 0] : '';
          if (key === 'mana' || key === 'mana2' || key === 'pt') { clearTimeout(followTimer); followTimer = setTimeout(() => followCost(key).catch(() => {}), 600); }
          return r;
        };
        wrapped.followCost = true;
        window.textEdited = wrapped;
      }
      const levelerPt = async letter => {
        const en = COLORS.find(c => c[0] === (letter === 'L' || !letter ? 'A' : letter))[1];
        const pt = availableFrames.find(f => f.name === en + ' PT');
        if (pt) { await put({ ...JSON.parse(JSON.stringify(pt)), masks: [] }); drawFrames(); }
      };
      let frameSwitch = 0;
      const switchTo = async (t, quiet, face, importColor) => {
        // "Già su questo tipo" solo se anche la versione della carta è la sua: da una cornice particolare (Dungeon,
        // Flip…) typeNow() dice "normal" e il clic su Normale non faceva niente.
        if (!t || (t.key === typeNow() && importColor === undefined && t.version.test(card.version || ''))) return;
        const request = ++frameSwitch;
        if (card.frames.length && !quiet) {
          const yes = await dialog({ title: tx('ui.cambiare_tipo_di_carta'), message: tx('ui.la_cornice_attuale_viene_sostituita'), ok: tx('ui.cambia'), cancel: tx('ui.annulla') });
          if (!yes) return;
        }
        if (!quiet && family(t.key) !== 'normal' && !isPw(t.key)) setAuto(false, true);
        const color = importColor || (card.frames.length ? currentColor() : 'W');
        seg.classList.add('st-busy');
        try {
          if (groupSel.value !== t.group) { groupSel.value = t.group; fire(groupSel, 'change'); await wait(() => [...packSel.options].some(o => o.value === t.pack)); }
          if (packSel.value !== t.pack) { window.__studioPackLoaded = ''; packSel.value = t.pack; fire(packSel, 'change'); await wait(() => window.__studioPackLoaded === t.pack); }
          await wait(() => availableFrames.length && availableFrames.some(f => (f.src || '').includes(t.src)));
          if (request !== frameSwitch) return;
          if (!t.version.test(card.version || '')) { window.__studioUnrotate?.(); await $('#loadFrameVersion').onclick(); }
          if (request !== frameSwitch) return;
          if (isPw(t.key)) await wait(() => $('#planeswalker-height-0') && card.text?.ability0);
          if (request !== frameSwitch) return;
          clearFrames();
          if (['split', 'fuse', 'aftermath'].includes(t.key)) {
            await put(frameFor(color, 'Bottom Half'));
            await put(frameFor(color, 'Top Half'));
          } else {
            await put(frameFor(color === 'L' && family(t.key) !== 'normal' && !availableFrames.some(f => f.name === 'Land Frame') ? 'A' : color, null, face));
          }
          if (isPw(t.key) && importColor === undefined) {
            if ($('#autoFrame')?.value !== 'false') await autoFrame();
            window.__studioPwRefresh?.(true);
          }
          drawFrames();
        } catch (e) {
          dialog({ title: tx('ui.tipo_di_carta'), message: tx('ui.non_sono_riuscito_a_caricare') });
        }
        if (request === frameSwitch) {
          seg.classList.remove('st-busy');
          paint();
        }
      };
      // Formato del planeswalker: Normale o Alto (per 4 abilità lunghe). Terzo livello: solo testo.
      const pwFormat = make('div', 'st-source st-pw-format');
      pwFormat.append(make('span', 'st-field-label', tx('pw.format')));
      const pwFormatSeg = make('div', 'st-seg st-seg-full');
      [['pw', 'pw.formatNormal'], ['pwTall', 'pw.formatTall']].forEach(([key, label]) => {
        const b = make('button', 'st-seg-btn', tx(label));
        b.type = 'button';
        b.dataset.key = key;
        b.onclick = () => {
          const variant = typeNow().includes('Borderless') ? key + 'Borderless' : key;
          return switchTo(TYPES.find(x => x.key === variant), true);
        };
        pwFormatSeg.append(b);
      });
      pwFormat.append(pwFormatSeg);
      pwFormat.hidden = true;
      seg.after(pwFormat);
      // Stile della carta normale: le varianti con l'illustrazione più grande (prima solo nel gruppo Showcase,
      // difficili da trovare). Stesso terzo livello del formato dei planeswalker.
      const normalStyle = make('div', 'st-source st-pw-format');
      normalStyle.append(make('span', 'st-field-label', tx('style.title')));
      const normalStyleSeg = make('div', 'st-seg st-seg-full');
      [['normal', 'style.classic'], ['normalExtended', 'style.extended'], ['normalBorderless', 'style.borderless'], ['normalFullart', 'style.fullart']].forEach(([key, label]) => {
        const b = make('button', 'st-seg-btn', tx(label));
        b.type = 'button';
        b.dataset.key = key;
        b.onclick = async () => {
          await switchTo(TYPES.find(x => x.key === key), true);
          // La nuova cornice non ha la targhetta di forza/costituzione: la rimetto se la carta ha F/C.
          if (String(card.text?.pt?.text || '').trim() && !card.frames.some(f => /Power\/Toughness/.test(f.name || ''))) {
            const en = COLORS.find(([l]) => l === currentColor())?.[1];
            const plate = availableFrames.find(f => f.name === en + ' Power/Toughness' && f.bounds);
            if (plate) { await put({ ...JSON.parse(JSON.stringify(plate)), masks: [] }); drawFrames(); }
          }
          refitArt();
        };
        normalStyleSeg.append(b);
      });
      normalStyle.append(normalStyleSeg);
      normalStyle.hidden = true;
      pwFormat.after(normalStyle);
      window.__studioTypeNow = () => family(typeNow());
      const refitArt = () => {
        const auto = $('#art-update-autofit');
        if (typeof autoFitArt !== 'function' || (auto && !auto.checked)) return;
        const fit = () => { if (art && art.naturalWidth > 1) autoFitArt(); };
        fit();
        // Se l'illustrazione sta ancora arrivando, la riadatto appena è pronta.
        if (art && !art.complete) art.addEventListener('load', () => setTimeout(fit, 0), { once: true });
      };
      // I pacchetti speciali sono scelti per famiglia. Il layout corrente resta disponibile
      // se non esiste un equivalente per la finitura della stampa.
      window.__studioImportFrame = ({ kind: typeKey = 'normal', structure = 'single', treatment, layout, face, mana, colors, devoid, type, text, halves: halfMana = [], halfTypes = [] }) => {
        const active = typeNow();
        const tall = active.includes('Tall');
        const wantPw = typeKey === 'pw';
        let key = 'normal';
        const order = Array.isArray(colors) && colors.length ? colors : manaColors(String(mana || '').toUpperCase());
        const letter = order.length > 1 ? 'M' : (order[0] || (/\bLand\b/.test(type || '') ? 'L' : 'A'));
        // Facce di bifronti e modali (anche pedine bifronti e carte reversibili): qualsiasi tipo su qualsiasi faccia.
        if (structure === 'dfc' || structure === 'modal') {
          const borderless = treatment === 'borderless';
          const side = face === 1 ? 1 : 0;
          const mode = structure;
          // Cornice bifronte apposita, se Card Conjurer ce l'ha per quel tipo e quella faccia.
          const kind = mode === 'modal' ? { normal: 'modal' }[typeKey]
            : { normal: 'transform', pw: 'pwTransform', saga: side === 0 ? 'saga' : null, battle: side === 0 ? 'battle' : null }[typeKey];
          if (kind) {
            if (family(active) === (kind === 'modal' ? 'modal' : 'dfc') && faceKind() === kind && faceSide() === side && /Borderless/.test(active) === borderless && currentColor() === letter) return;
            return makeFace(side, letter, borderless, kind).then(refitArt);
          }
          // Altrimenti (saga sul retro, planeswalker modale…): la cornice normale del tipo; l'icona la mette __studioDfcImported.
          const t = TYPES.find(x => x.key === typeKey) || TYPES.find(x => x.key === 'normal');
          if (kindNow() === typeKey && card.studioFaces && currentColor() === letter) return;
          return Promise.resolve(switchTo(t, true, undefined, letter)).then(() => {
            card.studioFaces = { side, other: null, pending: null, ...card.studioFaces, mode };
            if (typeKey === 'pw') window.__studioPwRefresh?.(true);
          }).then(refitArt);
        }
        // Altri tipi con cornice apposita: pacchetto del tipo, cornice del colore e, per le creature, la targhetta F/C.
        let special = SPECIAL_KINDS[typeKey];
        if (special && treatment === 'borderless' && special.borderless) special = { ...special, ...special.borderless };
        if (special) {
          // version sempre da ricaricare: una carta salvata a metà (versione giusta, aree di un'altra carta) si sistema.
          const t = { key: 'pack:' + special.pack, group: special.group, pack: special.pack, version: { test: () => false }, src: special.src };
          const toL = m => { const o = manaColors(String(m || '').toUpperCase()); return o.length > 1 ? 'M' : (o[0] || 'A'); };
          const color = special.color || (special.second && halfMana.length === 2 ? toL(halfMana[0]) : (letter === 'L' && !special.land ? 'A' : letter));
          const secondColor = special.second && halfMana.length === 2 ? toL(halfMana[1]) : null;
          return Promise.resolve(switchTo(t, true, undefined, color))
            .then(async () => {
              if (special.artBounds) card.artBounds = { ...special.artBounds };
              // Livello sotto la cornice (Dungeon: il pavimento di pietra "Floor"), come fa Card Conjurer con "complementary".
              if (special.under) {
                const base = availableFrames.find(f => f.name === special.under);
                if (base && !card.frames.some(f => f.name === special.under)) {
                  const f = JSON.parse(JSON.stringify(base)); f.masks = [];
                  card.frames.push(f);
                  await addFrame([], f);
                  const list = $('#frame-list');
                  if (list && list.firstElementChild) list.append(list.firstElementChild);
                  drawFrames();
                }
              }
              // Seconda parte (riquadro del presagio o di Prepare, porta destra della stanza) del suo colore, se diverso.
              if (secondColor && secondColor !== color) { const part = frameFor(secondColor, special.second); part.studioAdventurePage = true; await put(part); drawFrames(); }
              if (!/\bCreature\b/.test(halfTypes[0] || type || '')) return;
              const en = COLORS.find(c => c[0] === color)[1];
              const pt = availableFrames.find(f => f.name === en + ' Power/Toughness') || availableFrames.find(f => f.name === en + ' PT');
              if (pt) { await put({ ...JSON.parse(JSON.stringify(pt)), masks: [] }); drawFrames(); }
            })
            .then(refitArt);
        }
        // Livellatori: cornice Levelers del colore della carta e le tre targhette F/C (un'immagine sola, senza maschere).
        if (typeKey === 'leveler') {
          const t = { key: 'pack:Levelers', group: 'Standard-3', pack: 'Levelers', version: /^levelers$/i, src: '/levelers/regular/' };
          return Promise.resolve(switchTo(t, true, undefined, letter === 'L' ? 'A' : letter))
            .then(async () => {
              await levelerPt(letter);
            })
            .then(refitArt);
        }
        // Avventure: cornice a libro del colore della creatura; la pagina sinistra (l'avventura) del suo colore,
        // se diverso; la targhetta F/C del colore della creatura.
        if (typeKey === 'adventure') {
          const toLetter = m => { const o = manaColors(String(m || '').toUpperCase()); return o.length > 1 ? 'M' : (o[0] || 'A'); };
          const [creature, adventure] = (halfMana.length === 2 ? halfMana : [mana, mana]).map(toLetter);
          return Promise.resolve(switchTo(TYPES.find(t => t.key === 'adventure'), true, undefined, creature))
            .then(() => adventureExtras(creature, adventure, /\bCreature\b/.test(halfTypes[0] || type || '')))
            .then(refitArt);
        }
        // Divise: cornice del formato, poi il colore di ciascuna metà (classica e Fuse: la prima a sinistra; Aftermath: in alto).
        if (['split', 'fuse', 'aftermath'].includes(typeKey)) {
          const letters = (halfMana.length === 2 ? halfMana : [mana, mana]).map(m => { const o = manaColors(String(m || '').toUpperCase()); return o.length > 1 ? 'M' : (o[0] || 'A'); });
          const masks = typeKey === 'aftermath' ? ['Top Half', 'Bottom Half'] : ['Bottom Half', 'Top Half'];
          return Promise.resolve(switchTo(TYPES.find(t => t.key === typeKey), true, undefined, letters[0]))
            .then(async () => { for (let i = 0; i < 2; i++) await setHalf(masks[i], letters[i]); })
            .then(refitArt);
        }
        // Carta singola o parte di una fusione con un tipo speciale: saga, pedina (i capitoli li sistema __studioSagaImport).
        // Pedine: senza testo la cornice "Textless" (riga del tipo in basso, illustrazione più grande), altrimenti la
        // normale; le creature con la targhetta F/C; nome nero sulla barra bianca (le altre barre sono scure).
        if (typeKey === 'token' && text !== undefined) {
          const base = TYPES.find(t => t.key === 'token');
          const textless = !String(text).trim();
          const t = textless ? { ...base, key: 'pack:TokenTextless-1', pack: 'TokenTextless-1', version: /^tokenTextless$/i, src: '/token/textless/' }
            : { ...base, version: /^tokenRegular$/i };
          const color = letter === 'L' ? 'L' : letter;
          return Promise.resolve(switchTo(t, true, undefined, color))
            .then(async () => {
              if (card.text?.title) card.text.title.color = color === 'W' ? 'black' : 'white';
              if (/\bCreature\b/.test(type || '')) {
                const en = COLORS.find(c => c[0] === color)[1];
                const pt = availableFrames.find(f => f.name === en + ' Power/Toughness') || availableFrames.find(f => f.name === 'Colorless Power/Toughness');
                if (pt && !card.frames.some(f => /Power\/Toughness/.test(f.name || ''))) { await put({ ...JSON.parse(JSON.stringify(pt)), masks: [] }); drawFrames(); }
              }
              if (typeof drawTextBuffer === 'function') drawTextBuffer();
            })
            .then(refitArt);
        }
        if (typeKey === 'saga' || typeKey === 'token') {
          if (active === typeKey && currentColor() === letter) return;
          return Promise.resolve(switchTo(TYPES.find(t => t.key === typeKey), true, undefined, letter)).then(refitArt);
        }
        if (wantPw) {
          const standard = tall ? 'pwTall' : 'pw';
          key = treatment === 'borderless' ? standard + 'Borderless' : treatment === 'extended' && !tall ? 'pwExtended' : standard;
        } else if (layout === 'modal_dfc' && treatment === 'borderless') {
          key = 'modalBorderless';
        } else if (!devoid && !['split', 'aftermath', 'flip', 'transform', 'modal_dfc', 'double_faced_token', 'saga', 'class', 'battle', 'adventure'].includes(layout)) {
          if (treatment === 'borderless') key = 'normalBorderless';
          if (treatment === 'extended') key = 'normalExtended';
        }
        const fromTwoFaced = !!window.__studioTwoFaced?.();
        // Una carta normale importata torna normale da qualsiasi tipo speciale (saga, pedina, divisa, planeswalker...);
        // resta com'è solo se la carta è già normale (così una cornice normale scelta a mano non viene toccata).
        // Una cornice particolare scelta da Cornici o da un import precedente (Flip, Dungeon, Classe…) non è in TYPES
        // e typeNow() la chiama "normal": va riportata alla normale anche lei. Vanguard lascia la versione m15Regular
        // ma ha le sue aree di testo (niente costo di mana): anche questa è una carta particolare.
        const specialNow = (!!card.version && !TYPES.some(t => t.version.test(card.version))) || !!(card.text && !('mana' in card.text));
        if (key === active && key !== 'modalBorderless' && !fromTwoFaced && !(key === 'normal' && specialNow)) return;
        if (key === 'normal' && active === 'normal' && !fromTwoFaced && !specialNow) return;
        const manaOrder = Array.isArray(colors) && colors.length ? colors : manaColors(String(mana || '').toUpperCase());
        const color = manaOrder.length > 1 ? 'M' : (manaOrder[0] || 'A');
        // Dopo il cambio di stile l'illustrazione va riadattata ai nuovi limiti (una full art copre tutta la carta):
        // Card Conjurer l'ha già adattata alla cornice di prima.
        return Promise.resolve(switchTo(TYPES.find(t => t.key === key), true, face, color)).then(refitArt);
      };
      /* --- Carte bifronti: fronte e retro nella stessa carta ---
         La faccia visibile è la carta di Card Conjurer; l'altra resta dentro di lei, in
         card.studioFaces = { side: 0 fronte | 1 retro, other: JSON dell'altra faccia, pending: faccia ancora da importare }.
         Così salvataggio automatico e "Le mie carte" conservano entrambe senza altro lavoro. */
      // Trasformabili (gruppo DFC, un pacchetto per faccia) e modali (gruppo Modal, cornici "(Front)" e "(Back)" nello stesso pacchetto).
      const FACE_STYLE = {
        regular: [{ group: 'DFC', pack: 'M15TransformFront', test: /\/transform\/regular\/front/ }, { group: 'DFC', pack: 'M15TransformBack', test: /\/transform\/regular\/+(?:new\/)?back/ }],
        borderless: [{ group: 'DFC', pack: 'TransformBorderlessFront', test: /\/transform\/borderless\/[a-z]+f\./i }, { group: 'DFC', pack: 'TransformBorderlessBack', test: /\/transform\/borderless\/[a-z]+b\./i }],
        modal: [{ group: 'Modal-1', pack: 'ModalRegular', test: /\/modal\/regular\/[a-z]\.png/ }, { group: 'Modal-1', pack: 'ModalRegular', test: /\/modal\/regular\/[a-z]b\.png/ }],
        pwTransform: [{ group: 'Planeswalker', pack: 'PlaneswalkerTransformFront', test: /\/planeswalker\/transform\/[a-z]f\./ }, { group: 'Planeswalker', pack: 'PlaneswalkerTransformBack', test: /\/planeswalker\/transform\/[a-z]b\./ }],
        // Saga e battaglia esistono solo come fronte: il retro è una trasformabile normale.
        saga: [{ group: 'DFC', pack: 'SagaDFC', test: /\/saga\/dfc\// }, null],
        battle: [{ group: 'Standard-3', pack: 'Battle', test: /\/m15\/battle\// }, null],
        modalBorderless: [{ group: 'Modal-1', pack: 'ModalBorderless', test: /\/modal\/borderless\/[a-z]f\./ }, { group: 'Modal-1', pack: 'ModalBorderless', test: /\/modal\/borderless\/[a-z]b\./ }],
      };
      const twoFaced = () => !!card.studioFaces || ['dfc', 'modal'].includes(family(typeNow())) || ['sagaDFC', 'battle'].includes(card.version);
      // Struttura della carta e tipo della faccia o parte visibile (indipendenti: qualsiasi tipo su qualsiasi faccia).
      function structureNow() {
        if (card.studioMeld) return 'meld';
        if (card.studioFaces?.mode) return card.studioFaces.mode;
        if (family(typeNow()) === 'modal') return 'modal';
        return twoFaced() ? 'dfc' : 'single';
      }
      function kindNow() {
        const v = card.version || '';
        if (/^planeswalker/i.test(v)) return 'pw';
        if (/^saga/i.test(v)) return 'saga';
        if (v === 'battle') return 'battle';
        if (['split', 'fuse', 'aftermath'].includes(typeNow())) return 'split';
        if (typeNow() === 'token') return 'token';
        if (typeNow() === 'adventure') return 'adventure';
        return 'normal';
      }
      // Tipo della faccia visibile: un planeswalker trasformabile ha una faccia creatura e una planeswalker (Jace)
      // o due planeswalker (Arlinn): lo dice la cornice.
      const faceKind = () => card.version === 'sagaDFC' ? 'saga' : card.version === 'battle' ? 'battle'
        : family(typeNow()) === 'modal' ? 'modal' : /\/planeswalker\/transform\//.test(faceBase()?.src || '') ? 'pwTransform' : 'transform';
      const isBorderless = () => /Borderless/.test(typeNow());
      const styleFor = (side, kind, borderless) => {
        const key = ['pwTransform', 'saga', 'battle'].includes(kind) ? kind : kind === 'modal' ? (borderless ? 'modalBorderless' : 'modal') : (borderless ? 'borderless' : 'regular');
        return FACE_STYLE[key][side] || FACE_STYLE.regular[side];
      };
      const faceBase = () => card.frames.find(f => !f.studioFaceIcon && !f.studioFacePT && /\/(?:transform|modal|saga\/dfc|m15\/battle)\//.test(f.src || ''));
      function faceSide() {
        if (/back$/i.test(card.version || '')) return 1;
        const base = faceBase();
        if (/\(Back\)/.test(base?.name || '')) return 1;
        if (/\(Front\)/.test(base?.name || '')) return 0;
        const src = base?.src || '';
        if (Object.values(FACE_STYLE).some(st => st[1]?.test.test(src))) return 1;
        return /\/(?:transform|modal|saga\/dfc|m15\/battle)\//.test(src) ? 0 : null;
      }
      // Prepara una faccia nuova: pacchetto, misure e testi della faccia, poi la cornice del colore.
      async function makeFace(side, letter, borderless, kind = faceKind()) {
        const st = styleFor(side, kind, borderless);
        // La versione si carica una volta sola, qui sotto: caricata due volte (anche in automatico al cambio di
        // pacchetto) la battaglia, che è orizzontale, ruota l'anteprima partendo dalle misure sbagliate.
        const KEY = 'autoLoadFrameVersion', prev = localStorage.getItem(KEY);
        try {
          localStorage.setItem(KEY, 'false');
          if (groupSel.value !== st.group) { groupSel.value = st.group; fire(groupSel, 'change'); await wait(() => [...packSel.options].some(o => o.value === st.pack)); }
          if (packSel.value !== st.pack) { packSel.value = st.pack; fire(packSel, 'change'); }
          // Le cornici "New" sono di un altro pacchetto: aspetto quelle del pacchetto scelto.
          await wait(() => availableFrames.some(f => st.test.test(f.src || '') && !/\/new\//.test(f.src || '')));
          await new Promise(r => setTimeout(r, 50));
        } finally {
          if (prev !== null) localStorage.setItem(KEY, prev);
        }
        // Card Conjurer ruota l'anteprima della battaglia partendo dall'altezza della carta di prima: se quella è già
        // orizzontale (un'altra battaglia) la rotazione esce sbagliata e le due carte si sovrappongono. Torno prima in verticale.
        unrotate();
        await $('#loadFrameVersion').onclick();
        if (kind === 'pwTransform') await wait(() => $('#planeswalker-height-0') && card.text?.ability0);
        if (kind === 'saga') await wait(() => $('#saga-height-0') && card.text?.ability0).catch(() => {});
        clearFrames();
        await put(frameFor(letter, null, side));
        if (kind === 'pwTransform') window.__studioPwRefresh?.(true);
        drawFrames();
        paint();
      }
      function unrotate() {
        if (!card.landscape || typeof previewContext === 'undefined') return;
        previewContext.setTransform(1, 0, 0, 1, 0, 0);
        card.landscape = false;
        const w = card.width;
        card.width = card.height;
        card.height = w;
      }
      window.__studioUnrotate = unrotate;
      // Cornici "New" del retro: niente cerchio a sinistra, il triangolo è già a destra nella barra del titolo.
      const newStyleFace = () => /\/transform\/regular\/+new\//.test(faceBase()?.src || '');
      // Le cornici con il cerchio dell'icona a sinistra (tutte tranne le "New"): il nome parte dopo il cerchio.
      window.__studioFaceCircle = () => {
        const src = faceBase()?.src || '';
        // Cornici bifronti con il cerchio, oppure cornici normali di un tipo (saga, pedina...) con l'icona aggiunta da Studio.
        return (/\/transform\//.test(src) && !/\/new\//.test(src)) || (!faceBase() && !!card.studioFaces && card.frames.some(f => f.studioFaceIcon));
      };
      // Una cornice aggiunta a mano va in cima: targhetta F/C e icona tornano sopra di lei.
      let raising = false, lastCircle;
      const raiseFaceLayers = async () => {
        const mine = f => f.studioFacePT || f.studioFaceIcon;
        const first = card.frames.findIndex(mine);
        if (raising || first < 0 || card.frames.slice(0, first).every(mine)) return;
        raising = true;
        try {
          const layers = card.frames.filter(mine);
          removeFrames(mine);
          for (const f of layers.reverse()) await put(f);
          drawFrames();
        } finally { raising = false; }
      };
      const removeFrames = test => {
        for (let i = card.frames.length - 1; i >= 0; i--) {
          if (!test(card.frames[i])) continue;
          card.frames.splice(i, 1);
          const el = $('#frame-list')?.children[i];
          if (el) el.remove();
        }
      };
      // Mostra nel menu il pacchetto della faccia visibile. Il caricamento automatico della versione resta spento
      // per il tempo del cambio: la faccia ha già le sue misure e i suoi testi.
      const alignFacePack = async () => {
        // Faccia con la cornice normale del suo tipo (es. saga sul retro): il pacchetto di quel tipo.
        const t = !faceBase() && TYPES.find(x => x.key === kindNow());
        const side = faceSide() || 0;
        const st = t ? { group: t.group, pack: t.pack, test: { test: src => src.includes(t.src) } } : newStyleFace() ? { group: 'DFC', pack: 'M15TransformBackNew', test: /\/transform\/regular\/+new\// }
          : styleFor(side, faceKind(), isBorderless());
        if (packSel.value === st.pack && availableFrames.some(f => st.test.test(f.src || ''))) return;
        const KEY = 'autoLoadFrameVersion', prev = localStorage.getItem(KEY);
        try {
          localStorage.setItem(KEY, 'false');
          if (groupSel.value !== st.group) { groupSel.value = st.group; fire(groupSel, 'change'); await wait(() => [...packSel.options].some(o => o.value === st.pack)); }
          packSel.value = st.pack;
          fire(packSel, 'change');
          await wait(() => availableFrames.some(f => st.test.test(f.src || '')));
          await new Promise(r => setTimeout(r, 50));
        } finally {
          if (prev !== null) localStorage.setItem(KEY, prev);
        }
      };
      // Icona nell'angolo (sole/luna e simili) e forza/costituzione del retro scritta sul fronte.
      const FACE_ICONS = { sunmoondfc: ['sun.svg', 'moon.svg'], mooneldrazidfc: ['fullmoon.svg', 'emrakul.svg'],
        compasslanddfc: ['compass.svg', 'land.svg'], originpwdfc: ['spark.svg', 'planeswalker.svg'], fandfc: ['fanClosed.svg', 'fanOpen.svg'] };
      const ICON_BOUNDS = { x: 0.0594, y: 0.0505, width: 0.0734, height: 0.0524 };
      let faceBusy = false;
      window.__studioDfcImported = async (printing, index, pairing) => {
        const faces = printing.card_faces || [];
        const side = index === 1 ? 1 : 0;
        removeFrames(f => f.studioFaceIcon || f.studioFacePT);
        // Targhetta di forza/costituzione del colore della faccia, sotto l'icona.
        const en = COLORS.find(([l]) => l === currentColor())?.[1];
        const plate = String(card.text.pt?.text || '').trim() && availableFrames.find(f => f.name === en + ' Power/Toughness' && f.bounds);
        if (plate) await put({ ...JSON.parse(JSON.stringify(plate)), masks: [], studioFacePT: true });
        // Planeswalker trasformabili: lo scudo della fedeltà è un livello a parte nel pacchetto del retro.
        const shield = String(card.text.loyalty?.text || '').trim() && availableFrames.find(f => f.name === 'Loyalty Box' && f.bounds);
        if (shield) await put({ ...JSON.parse(JSON.stringify(shield)), masks: [], studioFacePT: true });
        const effect = Object.keys(FACE_ICONS).find(k => (printing.frame_effects || []).includes(k));
        // Senza un simbolo indicato dalla stampa: triangolo in su sul fronte e in giù sul retro, come sulle carte moderne.
        const icon = effect ? FACE_ICONS[effect][side] : side ? 'downArrow.png' : 'default.png';
        // Modali: il triangolo è già nella cornice; la barretta in basso descrive l'altra faccia
        // (tipo senza supertipi; costo di mana, o per una terra la sua abilità di mana).
        const other = faces[1 - side];
        if (printing.layout === 'modal_dfc' && other) {
          const kind = String(other.type_line || '').split('—')[0].replace(/\b(?:Legendary|Basic|Snow|World)\b/g, '').replace(/\s+/g, ' ').trim();
          const manaLine = /\bLand\b/.test(other.type_line || '') && String(other.oracle_text || '').split('\n').find(l => /\bAdd\b/.test(l));
          if (card.text.flipsideType) card.text.flipsideType.text = kind;
          if (card.text.flipSideReminder) card.text.flipSideReminder.text = other.mana_cost || manaLine || '';
        }
        const iconBounds = faceKind() === 'pwTransform' ? { ...ICON_BOUNDS, y: 0.0377 } : { ...ICON_BOUNDS };
        const ownIcon = faceBase() && (/\/modal\//.test(faceBase().src || '') || ['saga', 'battle'].includes(faceKind()) || newStyleFace());
        if (!ownIcon && (printing.layout === 'transform' || !faceBase())) await put({ name: tx('faces.icon'), src: '/img/frames/m15/transform/icons/' + icon, bounds: iconBounds, masks: [], studioFaceIcon: true });
        const back = faces[1];
        if (side === 0 && card.text.reminder) card.text.reminder.text = back && back.power !== undefined ? back.power + '/' + back.toughness : '';
        if (!pairing) card.studioFaces = { side, other: null, pending: faces.length > 1 ? { id: printing.id, face: 1 - side } : null, mode: printing.layout === 'modal_dfc' ? 'modal' : 'dfc' };
        drawFrames();
        if (typeof textEdited === 'function') textEdited();
        paintFaces();
      };
      // Importa la faccia rimasta in sospeso: dall'elenco già scaricato, altrimenti da Scryfall.
      const importPending = async p => {
        let list = typeof scryfallCard !== 'undefined' && Array.isArray(scryfallCard) ? scryfallCard : [];
        let index = list.findIndex(x => window.__studioPrintInfo?.(x)?.print?.id === p.id && window.__studioPrintInfo?.(x)?.index === p.face);
        if (index < 0) {
          const r = await fetch('https://api.scryfall.com/cards/' + encodeURIComponent(p.id));
          if (!r.ok) throw new Error('Scryfall ' + r.status);
          list = [];
          processScryfallCard(await r.json(), list);
          window.scryfallCard = list;
          index = p.face;
        }
        const sel = $('#import-index');
        if (![...sel.options].some(o => o.value === String(index))) {
          const o = document.createElement('option');
          o.value = String(index);
          o.textContent = list[index].name;
          sel.append(o);
        }
        sel.value = String(index);
        const before = art.src;
        await window.changeCardIndex({ studioPairing: true });
        // L'illustrazione arriva dopo il testo: aspetto che sia sulla faccia giusta prima di cambiarla.
        await wait(() => art.src !== before && art.complete, 9000).catch(() => {});
        await new Promise(r => setTimeout(r, 400));
      };
      // La battaglia è orizzontale: Card Conjurer ruota l'anteprima solo quando ne carica la versione.
      // Passando da una faccia all'altra tolgo o rimetto la stessa rotazione.
      const orientPreview = wasLandscape => {
        if (typeof previewContext === 'undefined' || wasLandscape === !!card.landscape) return;
        previewContext.setTransform(1, 0, 0, 1, 0, 0);
        if (card.landscape) {
          previewContext.translate(0, card.width / 2);
          previewContext.rotate(-Math.PI / 2);
          previewContext.scale(7 / 5, 5 / 7);
        }
      };
      window.__studioOrientPreview = orientPreview;
      // Battaglie: il ritaglio di Scryfall è solo la fascia visibile tra il nome e la riga del tipo (molto larga).
      // Adattato a tutta la carta veniva ingrandito di quasi 6 volte: lo adatto a quella fascia, centrato.
      const fitBattleArt = () => {
        const t = card.text?.title, ty = card.text?.type, b = card.artBounds;
        if (card.version !== 'battle' || !t || !ty || !b || !art.naturalWidth || !/\/art_crop\//.test(art.src)) return;
        // Solo la prima volta: tornando alla faccia o ricaricando restano gli spostamenti fatti a mano.
        if (card.studioBattleArt === art.src) return;
        card.studioBattleArt = art.src;
        if ($('#art-update-autofit') && !$('#art-update-autofit').checked) return;
        const top = t.y + t.height, bottom = ty.y + ty.height / 2;
        const W = b.width * card.width, H = (bottom - top) * card.height;
        const zoom = Math.max(W / art.naturalWidth, H / art.naturalHeight);
        $('#art-x').value = Math.round(b.x * card.width + (W - art.naturalWidth * zoom) / 2);
        $('#art-y').value = Math.round(top * card.height + (H - art.naturalHeight * zoom) / 2);
        $('#art-zoom').value = (zoom * 100).toFixed(4);
        $('#art-rotate').value = 0;
        artEdited();
      };
      art.addEventListener('load', () => setTimeout(fitBattleArt, 60));
      const faceSnapshot = () => {
        const c = JSON.parse(JSON.stringify(card));
        delete c.studioFaces;
        delete c.studioMeld;
        (c.frames || []).forEach(f => { delete f.image; (f.masks || []).forEach(m => delete m.image); });
        return JSON.stringify(c);
      };
      const showFace = async side => {
        const faces = card.studioFaces || { side: faceSide() || 0, other: null, pending: null };
        if (faceBusy || faces.side === side || !twoFaced()) return;
        faceBusy = true;
        const dim = setTimeout(() => document.body.classList.add('st-face-busy'), 250);
        paintFaces();
        try {
          // Un'illustrazione ancora in arrivo finirebbe sull'altra faccia: aspetto che sia pronta.
          if (!art.complete) await wait(() => art.complete, 6000).catch(() => {});
          const current = faceSnapshot();
          if (faces.other) {
            const wasLandscape = !!card.landscape;
            await window.__studioLoadJSON(faces.other);
            orientPreview(wasLandscape);
          } else {
            // Faccia nuova: la cornice standard della struttura (trasformabile o modale); il tipo si cambia dopo.
            await makeFace(side, card.frames.length ? currentColor() : 'W', isBorderless(), faces.mode === 'modal' || family(typeNow()) === 'modal' ? 'modal' : 'transform');
            Object.values(card.text).forEach(t => { t.text = ''; });
            uploadArt('/img/blank.png');
            if (faces.pending) await importPending(faces.pending);
          }
          card.studioFaces = { ...faces, side, other: current, pending: null };
          drawFrames();
          alignFacePack().catch(() => {});
          // Card Conjurer riscrive i testi dopo mezzo secondo: li disegno subito, così la faccia appare intera.
          if (typeof writingText !== 'undefined') clearTimeout(writingText);
          await window.drawText?.();
        } catch (e) {
          console.warn('Studio: cambio di faccia non riuscito', e);
          dialog({ title: tx('faces.label'), message: tx('faces.failed') });
        } finally {
          faceBusy = false;
          clearTimeout(dim);
          document.body.classList.remove('st-face-busy');
          paint();
          paintFaces();
        }
      };
      // "Questa faccia": creatura o magia, planeswalker, saga, battaglia. Cambia cornice e aree di testo della
      // faccia visibile; i testi con lo stesso nome (nome, costo, tipo, regole) restano.
      const FACE_KINDS = [['transform', 'faces.kindCard'], ['pwTransform', 'faces.kindPw'], ['saga', 'faces.kindSaga'], ['battle', 'faces.kindBattle']];
      const setFaceKind = async kind => {
        if (faceBusy || kind === faceKind() || !twoFaced()) return;
        faceBusy = true;
        paintFaces();
        try {
          const side = card.studioFaces ? card.studioFaces.side : (faceSide() || 0);
          const wasLandscape = !!card.landscape;
          await makeFace(side, card.frames.length ? currentColor() : 'W', false, kind);
          if (!wasLandscape && !card.landscape) orientPreview(wasLandscape);
          if (!card.studioFaces) card.studioFaces = { side, other: null, pending: null };
          if (typeof writingText !== 'undefined') clearTimeout(writingText);
          await window.drawText?.();
        } catch (e) {
          console.warn('Studio: tipo della faccia non cambiato', e);
          dialog({ title: tx('faces.kind'), message: tx('faces.failed') });
        } finally {
          faceBusy = false;
          paint();
          paintFaces();
        }
      };
      // Stesso aspetto di "Tipo di carta": titolo e selettore di secondo livello. Il titolo dice quale faccia stai cambiando.
      // Carte da fondere: ogni parte può essere una creatura/magia o un planeswalker (es. Urza, Planeswalker).
      // Le parti usano le cornici normali, non quelle trasformabili.
      const setMeldKind = async kind => {
        const want = { pwTransform: 'pw', transform: 'normal' }[kind] || kind;
        if (faceBusy || want === kindNow() || !TYPES.find(t => t.key === want)) return;
        faceBusy = true;
        paintFaces();
        try {
          await switchTo(TYPES.find(t => t.key === want), true, undefined, card.frames.length ? currentColor() : 'W');
          if (want === 'pw') window.__studioPwRefresh?.(true);
          if (typeof writingText !== 'undefined') clearTimeout(writingText);
          await window.drawText?.();
        } catch (e) {
          console.warn('Studio: tipo della parte non cambiato', e);
        } finally {
          faceBusy = false;
          paint();
          paintFaces();
        }
      };
      const faceType = make('div', 'st-face-kind');
      faceType.setAttribute('role', 'group');
      const faceTypeTitle = make('h5', 'input-description', tx('faces.kindFront'));
      faceType.append(faceTypeTitle);
      const faceTypeSeg = make('div', 'st-seg');
      const kindBtns = FACE_KINDS.map(([kind, label]) => {
        const b = make('button', 'st-seg-btn', tx(label));
        b.type = 'button';
        b.dataset.kind = kind;
        b.onclick = () => card.studioMeld ? setMeldKind(kind) : setFaceKind(kind);
        faceTypeSeg.append(b);
        return b;
      });
      faceType.append(faceTypeSeg);
      faceType.hidden = true;
      pwFormat.after(faceType);
      // Fronte / Retro sopra l'anteprima, solo per le bifronti.
      const facesEl = make('div', 'st-faces');
      facesEl.setAttribute('role', 'group');
      facesEl.setAttribute('aria-label', tx('faces.label'));
      const faceBtns = [tx('faces.front'), tx('faces.back')].map((label, side) => {
        const b = make('button', 'st-face-btn', label);
        b.type = 'button';
        b.onclick = () => showFace(side);
        facesEl.append(b);
        return b;
      });
      function paintFaces() {
        // Meld: tre parti con i loro nomi al posto di Fronte / Retro.
        const meld = card.studioMeld;
        faceBtns.forEach(b => { b.hidden = !!meld; });
        facesEl.classList.toggle('st-meld', !!meld);
        // Sulla carta unita: la linea dove si toccano i retri delle due carte (vedi .st-meld-seam).
        document.body.classList.toggle('st-meld-result', !!meld && meld.part === 2);
        meldBtns.forEach((b, i) => {
          b.hidden = !meld;
          if (!meld) return;
          b.textContent = meldLabel(i);
          b.title = meldFull(i);
          b.classList.toggle('st-on', i === meld.part);
          b.setAttribute('aria-pressed', String(i === meld.part));
          b.disabled = faceBusy;
        });
        faceType.hidden = true;
        if (meld) {
          facesEl.hidden = false;
          faceType.hidden = true;
          faceTypeTitle.textContent = tx('meld.kind');
          faceType.setAttribute('aria-label', faceTypeTitle.textContent);
          const nowKind = isPw(typeNow()) ? 'pwTransform' : /^saga/i.test(card.version || '') ? 'saga' : 'transform';
          kindBtns.forEach(b => {
            b.hidden = !['transform', 'pwTransform', 'saga'].includes(b.dataset.kind);
            b.classList.toggle('st-on', b.dataset.kind === nowKind);
            b.disabled = faceBusy;
          });
          return;
        }
        const on = twoFaced();
        facesEl.hidden = !on;
        // Il tipo della faccia vale per le trasformabili (le modali hanno un solo tipo di cornice).
        const kindOn = false;
        faceType.hidden = !kindOn;
        if (kindOn) {
          const back = (card.studioFaces ? card.studioFaces.side : faceSide()) === 1;
          const now = faceKind();
          faceTypeTitle.textContent = tx(back ? 'faces.kindBack' : 'faces.kindFront');
          faceType.setAttribute('aria-label', faceTypeTitle.textContent);
          kindBtns.forEach(b => {
            b.hidden = back && ['saga', 'battle'].includes(b.dataset.kind);
            b.classList.toggle('st-on', b.dataset.kind === now);
            b.disabled = faceBusy;
          });
        }
        if (!on) return;
        const side = card.studioFaces ? card.studioFaces.side : (faceSide() || 0);
        faceBtns.forEach((b, i) => { b.classList.toggle('st-on', i === side); b.setAttribute('aria-pressed', String(i === side)); b.disabled = faceBusy; });
      }
      /* --- Carte meld: due carte (es. Bruna e Gisela) che unite formano la terza (Brisela) ---
         card.studioMeld = { part: 0 | 1 | 2 (la carta unita), stash: [JSON delle parti], ids: [Scryfall], names: [nomi] }.
         La parte visibile è la carta di Card Conjurer; le altre restano dentro di lei. */
      const plainTitle = () => String(card.text?.title?.text || '').replace(/\{[^}]*\}/g, '').trim();
      const meldFull = i => String((i === card.studioMeld?.part ? plainTitle() : '') || card.studioMeld?.names?.[i] || '').trim();
      const meldLabel = i => {
        // Nome breve (prima della virgola); se due parti hanno lo stesso (Urza, Lord Protector / Urza, Planeswalker) uso la parte dopo la virgola.
        const short = k => meldFull(k).split(',')[0].trim();
        const dup = [0, 1, 2].filter(k => k !== i && short(k) && short(k) === short(i)).length > 0;
        const n = dup ? (meldFull(i).split(',').slice(1).join(',').trim() || meldFull(i)) : short(i);
        return n || (i === 2 ? tx('meld.result') : tx('meld.part').replace('{n}', i + 1));
      };
      const meldBtns = [0, 1, 2].map(i => {
        const b = make('button', 'st-face-btn', '');
        b.type = 'button';
        b.hidden = true;
        b.onclick = () => showMeld(i);
        facesEl.append(b);
        return b;
      });
      const showMeld = async i => {
        const meld = card.studioMeld;
        if (!meld || faceBusy || meld.part === i) return;
        faceBusy = true;
        const dim = setTimeout(() => document.body.classList.add('st-face-busy'), 250);
        paintFaces();
        try {
          if (!art.complete) await wait(() => art.complete, 6000).catch(() => {});
          meld.stash[meld.part] = faceSnapshot();
          const wasLandscape = !!card.landscape;
          meld.names[meld.part] = plainTitle() || meld.names[meld.part];
          if (meld.stash[i]) await window.__studioLoadJSON(meld.stash[i]);
          else if (meld.ids[i]) await importPending({ id: meld.ids[i], face: 0 });
          else {
            // Parte nuova di una meld fatta da zero: stessa cornice, testi e illustrazione vuoti.
            Object.values(card.text).forEach(t => { t.text = ''; });
            uploadArt('/img/blank.png');
          }
          orientPreview(wasLandscape);
          meld.part = i;
          card.studioMeld = meld;
          drawFrames();
          if (typeof writingText !== 'undefined') clearTimeout(writingText);
          await window.drawText?.();
        } catch (e) {
          console.warn('Studio: parte meld non caricata', e);
          dialog({ title: tx('meld.label'), message: tx('faces.failed') });
        } finally {
          faceBusy = false;
          clearTimeout(dim);
          document.body.classList.remove('st-face-busy');
          paint();
          paintFaces();
        }
      };
      // Importa: una delle tre carte riempie le parti da all_parts di Scryfall (le altre si importano quando le apri).
      window.__studioMeldImported = print => {
        const parts = print.all_parts || [];
        const pieces = parts.filter(x => x.component === 'meld_part');
        const result = parts.find(x => x.component === 'meld_result');
        if (pieces.length !== 2 || !result) { delete card.studioMeld; return; }
        const list = [...pieces, result];
        let part = list.findIndex(x => x.id === print.id);
        if (part < 0) part = list.findIndex(x => x.name === print.name);
        delete card.studioFaces;
        card.studioMeld = { part: Math.max(0, part), stash: [null, null, null], ids: list.map(x => x.id), names: list.map(x => x.name) };
        paintFaces();
      };
      window.__studioFaces = { el: facesEl, paint: paintFaces, show: showFace };
      window.__studioTwoFaced = twoFaced;
      // Scarica: per una bifronte due file, prima il fronte e poi il retro.
      if (typeof window.downloadCard === 'function' && !window.downloadCard.studioFaces) {
        const download = window.downloadCard;
        const settle = async () => {
          await wait(() => art.complete && card.frames.every(f => !f.image || f.image.complete), 9000).catch(() => {});
          await new Promise(r => setTimeout(r, 700));
        };
        const save = (url, name, alt) => {
          if (alt) {
            const w = window.open('about:blank');
            setTimeout(() => { if (!w) return; w.document.title = name; const im = w.document.body.appendChild(w.document.createElement('img')); im.src = url; im.style = 'max-height:100vh;max-width:100vw'; w.document.body.style = 'margin:0;text-align:center;background:#888'; }, 0);
            return;
          }
          const a = document.createElement('a');
          a.download = name; a.href = url; a.target = '_blank';
          document.body.appendChild(a); a.click(); a.remove();
        };
        // I retri delle due parti: la carta unita, ruotata di 90° in senso antiorario e ingrandita sulle due carte
        // affiancate (prima parte a sinistra = metà alta), poi tagliata a metà; ogni metà ha i suoi angoli arrotondati.
        const meldBacks = result => {
          const W = result.width, H = result.height;
          const both = document.createElement('canvas');
          both.width = W * 2; both.height = H;
          const b = both.getContext('2d');
          const scale = Math.max(2 * W / H, H / W);
          b.translate(W, H / 2);
          b.rotate(-Math.PI / 2);
          b.drawImage(result, -W * scale / 2, -H * scale / 2, W * scale, H * scale);
          return [0, 1].map(i => {
            const half = document.createElement('canvas');
            half.width = W; half.height = H;
            const h = half.getContext('2d');
            h.drawImage(both, i * W, 0, W, H, 0, 0, W, H);
            if (!card.noCorners && typeof corner !== 'undefined' && corner.complete) {
              const size = 59 * W / (typeof getStandardWidth === 'function' ? getStandardWidth() : 2010);
              // Come Card Conjurer: lo stesso ritaglio ruotato su ciascun angolo.
              h.globalCompositeOperation = 'destination-out';
              h.drawImage(corner, 0, 0, size, size);
              h.rotate(Math.PI / 2); h.drawImage(corner, 0, -W, size, size);
              h.rotate(Math.PI / 2); h.drawImage(corner, -W, -H, size, size);
              h.rotate(Math.PI / 2); h.drawImage(corner, -H, 0, size, size);
              h.setTransform(1, 0, 0, 1, 0, 0);
            }
            return half;
          });
        };
        // Nomi abbinati: fronte e retro portano il nome del fronte, così stanno vicini e si accoppiano a colpo d'occhio.
        const cleanName = n => String(n || tx('sheet.untitled')).replace(/[\\/:*?"<>|]+/g, '').trim();
        const named = (name, fn) => {
          const original = window.getCardName;
          window.getCardName = () => name;
          try { return fn(); } finally { window.getCardName = original; }
        };
        const meldDownload = async function (alt, jpeg) {
          const start = card.studioMeld.part;
          let result = null;
          for (const i of [0, 1, 2]) {
            if (card.studioMeld.part !== i) { await showMeld(i); await settle(); }
            card.studioMeld.names[i] = plainTitle() || card.studioMeld.names[i];
            const base = cleanName(card.studioMeld.names[i] || meldLabel(i));
            named(i === 2 ? base : base + ' - ' + tx('print.front'), () => download.call(this, alt, jpeg));
            if (i === 2) {
              result = document.createElement('canvas');
              result.width = cardCanvas.width; result.height = cardCanvas.height;
              result.getContext('2d').drawImage(cardCanvas, 0, 0);
            }
          }
          if (result) {
            const type = jpeg ? 'image/jpeg' : 'image/png', ext = jpeg ? '.jpeg' : '.png';
            meldBacks(result).forEach((half, i) => save(half.toDataURL(type, 0.9), cleanName(card.studioMeld.names[i] || meldLabel(i)) + ' - ' + tx('print.back') + ext, alt));
          }
          if (card.studioMeld.part !== start) await showMeld(start);
        };
        const both = async function (alt, jpeg) {
          if (card.studioMeld && !faceBusy) return meldDownload.apply(this, arguments);
          if (!card.studioFaces || !twoFaced() || faceBusy) return download.apply(this, arguments);
          const start = card.studioFaces.side;
          let frontName = '';
          for (const side of [0, 1]) {
            if (card.studioFaces.side !== side) { await showFace(side); await settle(); }
            if (side === 0) frontName = cleanName(plainTitle());
            named(frontName + ' - ' + tx(side ? 'print.back' : 'print.front'), () => download.call(this, alt, jpeg));
          }
          if (card.studioFaces.side !== start) await showFace(start);
        };
        both.studioFaces = true;
        window.downloadCard = both;

        /* --- Foglio di stampa: A4, carte a grandezza reale (63 × 88 mm) in una griglia 3 × 3 con i segni di taglio.
           Seconda pagina con i retri a specchio: stampando fronte-retro (lato lungo) ogni retro cade dietro il suo fronte. */
        const shot = () => cardCanvas.toDataURL('image/png');
        const collect = async () => {
          if (card.studioMeld) {
            const start = card.studioMeld.part, fronts = [];
            let result = null;
            for (const i of [0, 1, 2]) {
              if (card.studioMeld.part !== i) await showMeld(i);
              await settle();
              if (i < 2) fronts.push(shot());
              else { result = document.createElement('canvas'); result.width = cardCanvas.width; result.height = cardCanvas.height; result.getContext('2d').drawImage(cardCanvas, 0, 0); }
            }
            const backs = meldBacks(result).map(c => c.toDataURL('image/png'));
            if (card.studioMeld.part !== start) await showMeld(start);
            return fronts.map((front, i) => ({ front, back: backs[i] }));
          }
          if (card.studioFaces && twoFaced()) {
            const start = card.studioFaces.side, faces = [];
            for (const side of [0, 1]) {
              if (card.studioFaces.side !== side) await showFace(side);
              await settle();
              faces.push(shot());
            }
            if (card.studioFaces.side !== start) await showFace(start);
            return [{ front: faces[0], back: faces[1] }];
          }
          await settle();
          return [{ front: shot(), back: null }];
        };
        window.__studioCollectFaces = collect; // usato dalla Stampa: [{ front, back }] della carta aperta (bifronti e fusioni comprese)
        window.__studioPrintSheet = async () => {
          if (faceBusy) return;
          // Il foglio si apre dentro Studio (niente finestre nuove, che i browser possono bloccare).
          // In stampa compare solo lui: vedi "@media print" in studio.css.
          document.querySelector('.st-print')?.remove();
          const sheet = make('div', 'st-print');
          sheet.setAttribute('role', 'dialog');
          sheet.setAttribute('aria-label', tx('print.title'));
          const bar = make('div', 'st-print-bar');
          const info = make('div', 'st-print-info');
          info.append(make('strong', 'st-print-title', tx('print.title')), make('span', 'st-print-how', tx('print.preparing')));
          const close = make('button', 'st-btn st-btn-quiet', tx('print.close'));
          close.type = 'button';
          close.onclick = () => sheet.remove();
          const go = make('button', 'st-btn st-btn-primary', tx('print.button'));
          go.type = 'button';
          go.disabled = true;
          go.onclick = () => window.print();
          bar.append(info, close, go);
          const pagesEl = make('div', 'st-print-pages');
          sheet.append(bar, pagesEl);
          document.body.append(sheet);
          const onKey = e => { if (e.key === 'Escape') { sheet.remove(); document.removeEventListener('keydown', onKey); } };
          document.addEventListener('keydown', onKey);
          let items;
          try { items = await collect(); } catch (e) { sheet.remove(); dialog({ title: tx('print.title'), message: tx('faces.failed') }); return; }
          const pages = [items.map(x => x.front)];
          if (items.some(x => x.back)) pages.push(items.map(x => x.back));
          info.querySelector('.st-print-how').textContent = tx(pages.length > 1 ? 'print.howDuplex' : 'print.howSingle');
          const CW = 63, CH = 88, X0 = (210 - 3 * CW) / 2, Y0 = (297 - 3 * CH) / 2, MARK = 5;
          pages.forEach((list, p) => {
            const page = make('div', 'st-print-page');
            list.forEach((src, i) => {
              if (!src || i > 8) return;
              const row = Math.floor(i / 3), col = i % 3;
              // Retri: colonne a specchio, perché il foglio si gira sul lato lungo.
              const c = p === 1 ? 2 - col : col;
              const img = make('img');
              img.src = src;
              img.alt = '';
              img.style.left = (X0 + c * CW) + 'mm';
              img.style.top = (Y0 + row * CH) + 'mm';
              page.append(img);
            });
            // Segni di taglio sui margini, in corrispondenza dei bordi delle carte.
            const mark = (l, t, w2, h2) => { const m = make('i', 'st-print-mark'); Object.assign(m.style, { left: l + 'mm', top: t + 'mm', width: w2 + 'mm', height: h2 + 'mm' }); page.append(m); };
            for (let k = 0; k <= 3; k++) {
              const x = X0 + k * CW, y = Y0 + k * CH;
              mark(x - 0.1, Y0 - MARK - 1, 0.2, MARK); mark(x - 0.1, Y0 + 3 * CH + 1, 0.2, MARK);
              mark(X0 - MARK - 1, y - 0.1, MARK, 0.2); mark(X0 + 3 * CW + 1, y - 0.1, MARK, 0.2);
            }
            pagesEl.append(page);
          });
          go.disabled = false;
          go.focus();
        };
      }
      // All'avvio il riquadro delle cornici mostra il pacchetto del tipo della carta (non sempre quello normale).
      document.addEventListener('studio-ready', async () => {
        const t = TYPES.find(x => x.key === typeNow());
        // Bifronti: il pacchetto della faccia visibile, senza ricaricarne la versione (rimetterebbe le misure del fronte).
        if (window.__studioTwoFaced?.()) return alignFacePack().catch(() => {});
        if (!t || t.key === 'normal' || availableFrames.some(f => (f.src || '').includes(t.src))) return;
        // Solo l'elenco: la carta ripristinata ha già la sua versione e le sue misure (es. pedina senza testo,
        // "tokenTextless"), che "Carica la versione in automatico" rimetterebbe a quelle del pacchetto normale.
        window.__studioHoldAuto?.();
        try {
          if (groupSel.value !== t.group) { groupSel.value = t.group; fire(groupSel, 'change'); await wait(() => [...packSel.options].some(o => o.value === t.pack)); }
          if (packSel.value !== t.pack) {
            const before = $('#loadFrameVersion').onclick;
            packSel.value = t.pack; fire(packSel, 'change');
            await wait(() => $('#loadFrameVersion').onclick !== before).catch(() => {});
          }
        } catch (e) { /* resta il pacchetto di prima */ }
        finally { window.__studioReleaseAuto?.(); }
      });
      // I due colori della coppia si applicano ai lati del filetto, sopra alla base dorata.
      const manaColors = mana => ['W', 'U', 'B', 'R', 'G'].filter(c => new RegExp('\\{[^}]*' + c + '[^}]*\\}').test(mana));
      const guildColors = (colors, mana) => {
        if (colors.length !== 2) return [];
        const pair = cardFrameProperties(colors, mana, 'Planeswalker', '');
        return [pair.pinline, pair.pinlineRight];
      };
      const guildSide = (letter, side) => {
        const layer = frameFor(letter, 'Pinline');
        const half = side === 'left' ? 'Left' : 'Right';
        layer.masks.push({ src: '/img/frames/mask' + half + 'Half.png', name: half + ' Half' });
        layer.studioPwSide = side;
        return layer;
      };
      const isDevoid = () => {
        const lines = Object.entries(card.text || {})
          .filter(([key]) => /^(?:rules|ability\d|studioPwAbove|studioPwBelow)$/.test(key))
          .flatMap(([, box]) => String(box.text || '').split('\n').map(line => line.trim()));
        return lines.some(line => /^(?:devoid|vacuità)(?:$|[\s,({])/i.test(line)
          || (card.studioImportedDevoid && line === card.studioImportedDevoid));
      };
      const devoidBounds = { x: 0.04, y: 0.1039, width: 0.92, height: 0.9229 };
      const devoidAuto = async () => {
        const mana = String(card.text.mana?.text || '').toUpperCase();
        const colors = manaColors(mana);
        const color = colors.length > 1 ? 'M' : (colors[0] || 'A');
        const root = '/img/frames/m15/devoid/m15Devoid';
        const frameSrc = root + 'Frame' + color + '.png';
        const ptSrc = card.text.pt?.text ? root + 'PT.png' : '';
        const presented = card.frames.filter(f => f.studioDevoid);
        if (presented.some(f => f.src === frameSrc) && (ptSrc ? presented.some(f => f.src === ptSrc) : presented.length === 1)) return;
        if (!card.studioDevoidBounds) card.studioDevoidBounds = { ...card.artBounds };
        card.artBounds = { ...devoidBounds };
        clearFrames();
        await put({ name: COLORS.find(c => c[0] === color)[1] + ' Frame', src: frameSrc, masks: [], studioDevoid: true });
        if (ptSrc) await put({ name: 'Devoid Power/Toughness', src: ptSrc, masks: [], studioDevoid: true,
          bounds: { x: 0.7573, y: 0.8848, width: 0.188, height: 0.0733 } });
        if (art.complete && art.naturalWidth > 1) autoFitArt();
        drawFrames();
      };
      // Cornice automatica dei Planeswalker e delle carte normali con Devoid.
      if (typeof window.autoFrame === 'function' && !window.autoFrame.studio) {
        const origAuto = window.autoFrame;
        let pwBusy = false;
        const pwAuto = async () => {
          if (pwBusy) return;
          const mana = String((card.text.mana || {}).text || '').toUpperCase();
          const cols = manaColors(mana);
          const devoid = isDevoid();
          const letter = devoid ? 'A' : cols.length > 1 ? 'M' : (cols[0] || 'A');
          const kind = typeNow();
          const pair = devoid || (kind !== 'pw' && kind !== 'pwTall') ? [] : guildColors(cols, mana);
          const base = card.frames.find(f => !f.studioNickname && !f.studioPwSide);
          const cur = base && COLORS.find(([, en]) => String(base.name).startsWith(en));
          const t = TYPES.find(x => x.key === typeNow()) || TYPES.find(x => x.key === 'pw');
          const sides = card.frames.filter(f => f.studioPwSide);
          const expected = [['left', pair[0]], ['right', pair[1]]];
          const correctSides = sides.length === pair.length && (!pair.length || expected.every(([side, c]) => {
            const name = COLORS.find(([letter]) => letter === c)[1] + ' Frame';
            return sides.some(f => f.studioPwSide === side && f.name === name && f.src.includes(t.src));
          }));
          if (cur?.[0] === letter && String(base.src || '').includes(t.src) && correctSides) return;
          pwBusy = true;
          try {
            // Dopo una ricarica le cornici in memoria possono essere quelle normali: carico prima il pacchetto giusto.
            if (!availableFrames.some(f => (f.src || '').includes(t.src))) {
              if (groupSel.value !== t.group) { groupSel.value = t.group; fire(groupSel, 'change'); await wait(() => [...packSel.options].some(o => o.value === t.pack)); }
              if (packSel.value !== t.pack) { packSel.value = t.pack; fire(packSel, 'change'); }
              await wait(() => availableFrames.some(f => (f.src || '').includes(t.src)));
            }
            clearFrames();
            await put(frameFor(letter));
            if (pair.length) {
              await put(guildSide(pair[0], 'left'));
              await put(guildSide(pair[1], 'right'));
            }
            drawFrames();
            paint();
          } catch (e) { console.warn('Studio: cornice planeswalker non caricata', e); } finally { pwBusy = false; }
        };
        const autoW = function () {
          const automatic = $('#autoFrame');
          if (automatic?.value === 'false') return;
          // Bifronti e modali tengono la loro cornice, anche quando una faccia è un planeswalker, una saga o una battaglia.
          if (window.__studioTwoFaced?.() || card.studioFaces) return;
          if (/^planeswalker/i.test(card.version || '')) return pwAuto();
          // La cornice automatica di Card Conjurer mette cornici normali: su saghe, pedine e altri tipi le sostituirebbe.
          if (!['normal', 'normalBorderless', 'normalExtended'].includes(typeNow()) || /^saga/i.test(card.version || '')) return;
          const variant = { normalBorderless: 'Borderless', normalExtended: 'M15ExtendedArtShort' }[typeNow()];
          if (variant && automatic) {
            const previous = automatic.value;
            automatic.value = variant;
            try { return origAuto.apply(this, arguments); } finally { automatic.value = previous; }
          }
          if (typeNow() === 'normal' && isDevoid()) return devoidAuto();
          if (typeNow() === 'normal' && card.studioDevoidBounds) {
            card.artBounds = card.studioDevoidBounds;
            delete card.studioDevoidBounds;
            if (art.complete && art.naturalWidth > 1) autoFitArt();
          }
          return origAuto.apply(this, arguments);
        };
        autoW.studio = true;
        window.autoFrame = autoW;
      }
      // Fusione non è un tipo a sé: è l'interruttore "Fusione" dentro Divisa. "Da fondere" = carte meld.
      const leaveMeld = async () => {
        if (!card.studioMeld) return true;
        const yes = await dialog({ title: tx('meld.leaveTitle'), message: tx('meld.leave'), ok: tx('meld.leaveOk'), cancel: tx('bar.cancel'), danger: true });
        if (!yes) return false;
        delete card.studioMeld;
        return true;
      };
      // Icona della trasformazione su una faccia che usa la cornice normale del suo tipo.
      const addFaceIcon = async side => {
        removeFrames(f => f.studioFaceIcon);
        await put({ name: tx('faces.icon'), src: '/img/frames/m15/transform/icons/' + (side ? 'downArrow.png' : 'default.png'), bounds: { ...ICON_BOUNDS }, masks: [], studioFaceIcon: true });
        drawFrames();
      };
      // Tipo della faccia visibile di una bifronte o modale. Dove Card Conjurer ha la cornice apposita la uso,
      // altrimenti la cornice normale del tipo con l'icona della trasformazione.
      const setFaceType = async (key, force) => {
        if (faceBusy || (!force && key === kindNow())) return;
        const mode = structureNow();
        const side = card.studioFaces ? card.studioFaces.side : (faceSide() || 0);
        const letter = card.frames.length ? currentColor() : 'W';
        const special = mode === 'dfc'
          ? { normal: 'transform', pw: 'pwTransform', saga: side === 0 ? 'saga' : null, battle: side === 0 ? 'battle' : null }[key]
          : { normal: 'modal' }[key];
        faceBusy = true;
        paintFaces();
        try {
          const wasLandscape = !!card.landscape;
          if (special) {
            await makeFace(side, letter, false, special);
            if (!wasLandscape && !card.landscape) orientPreview(wasLandscape);
          } else if (TYPES.find(t => t.key === key)) {
            await switchTo(TYPES.find(t => t.key === key), true, undefined, letter);
            if (key === 'pw') window.__studioPwRefresh?.(true);
            await addFaceIcon(side);
          }
          card.studioFaces = { side, other: null, pending: null, ...card.studioFaces, mode };
          // La nuova cornice non ha la targhetta di forza/costituzione: la rimetto se la faccia ha F/C.
          if (String(card.text.pt?.text || '').trim() && !card.frames.some(f => /Power\/Toughness/.test(f.name || ''))) {
            const en = COLORS.find(([l]) => l === currentColor())?.[1];
            const plate = availableFrames.find(f => f.name === en + ' Power/Toughness' && f.bounds);
            if (plate) { await put({ ...JSON.parse(JSON.stringify(plate)), masks: [], studioFacePT: true }); drawFrames(); }
          }
          if (typeof writingText !== 'undefined') clearTimeout(writingText);
          await window.drawText?.();
        } catch (e) {
          console.warn('Studio: tipo della faccia non cambiato', e);
          dialog({ title: tx('faces.kind'), message: tx('faces.failed') });
        } finally {
          faceBusy = false;
          paint();
          paintFaces();
        }
      };
      const setType = async key => {
        // Da una cornice particolare (Dungeon, Flip…) kindNow() dice "normal": il clic su Normale deve riportarla normale.
        const outsideTypes = !!card.version && !TYPES.some(t => t.version.test(card.version));
        if (faceBusy || (key === kindNow() && !outsideTypes)) return;
        const structure = structureNow();
        if (structure === 'meld') return setMeldKind(key);
        if (structure !== 'single') return setFaceType(key);
        if (key === 'battle') {
          await makeFace(0, card.frames.length ? currentColor() : 'W', false, 'battle');
          card.studioFaces = { side: 0, other: null, pending: null, mode: 'dfc' };
        } else {
          await switchTo(TYPES.find(t => t.key === key));
        }
        paint();
      };
      // Struttura: una faccia, bifronte, modale o fusione. La faccia visibile tiene il suo tipo.
      const setStructure = async target => {
        const now = structureNow();
        if (faceBusy || target === now) return;
        if (now === 'meld' && !(await leaveMeld())) return;
        if (target === 'meld') {
          if (card.studioFaces?.other && !(await dialog({ title: tx('struct.leaveTitle'), message: tx('struct.leave'), ok: tx('struct.leaveOk'), cancel: tx('bar.cancel'), danger: true }))) return;
          return startMeld();
        }
        if (target === 'single') {
          if (card.studioFaces?.other && !(await dialog({ title: tx('struct.leaveTitle'), message: tx('struct.leave'), ok: tx('struct.leaveOk'), cancel: tx('bar.cancel'), danger: true }))) return;
          const kind = kindNow();
          delete card.studioFaces;
          removeFrames(f => f.studioFaceIcon);
          // Le cornici bifronti tornano quelle del tipo (trasformabile → normale, planeswalker, saga).
          if (faceBase() || card.version === 'battle') {
            const key = kind === 'battle' ? 'normal' : kind;
            await switchTo(TYPES.find(t => t.key === key) || TYPES.find(t => t.key === 'normal'), true, undefined, card.frames.length ? currentColor() : 'W');
            if (key === 'pw') window.__studioPwRefresh?.(true);
          }
          drawFrames();
          paint();
          return;
        }
        card.studioFaces = { side: 0, other: null, pending: null, ...card.studioFaces, mode: target };
        await setFaceType(kindNow(), true);
      };
      [['single', 'struct.single'], ['dfc', 'struct.dfc'], ['modal', 'struct.modal'], ['meld', 'meld.type']].forEach(([key, label]) => {
        const b = make('button', 'st-seg-btn', tx(label));
        b.type = 'button';
        b.dataset.key = key;
        b.onclick = () => setStructure(key);
        segStruct.append(b);
      });
      // Avventura non è qui: si sceglie da Cornici (le cornici particolari caricano da sole i loro campi di testo).
      ['normal', 'pw', 'saga', 'battle', 'token', 'split'].forEach(key => {
        const t = TYPES.find(x => x.key === key);
        const b = make('button', 'st-seg-btn', t ? t.label : tx('faces.kindBattle'));
        b.type = 'button';
        b.dataset.key = key;
        b.onclick = () => setType(key);
        seg.append(b);
      });
      // Una meld da zero: la carta attuale diventa la prima parte; le altre due nascono vuote quando le apri.
      const startMeld = async () => {
        if (card.studioMeld) return;
        // Una parte può essere carta normale, planeswalker o saga: solo bifronti, modali e divise tornano normali.
        if (window.__studioTwoFaced?.() || ['split', 'fuse', 'aftermath', 'token'].includes(typeNow())) await switchTo(TYPES.find(t => t.key === 'normal'), true, undefined, card.frames.length ? currentColor() : 'W');
        delete card.studioFaces;
        card.studioMeld = { part: 0, stash: [null, null, null], ids: [null, null, null], names: ['', '', ''] };
        paint();
      };
      // Formato della divisa: Classica · Fuse (barra in basso che attraversa le due metà) · Aftermath (seconda metà girata, in basso).
      // Classica e Fuse hanno la prima metà a sinistra (aree "…2"), Aftermath in alto (aree senza numero): passando
      // da una famiglia all'altra scambio testi, colori e illustrazioni, così ogni metà resta con i suoi.
      const SPLIT_FORMATS = [['split', 'split.classic'], ['fuse', 'fuse.name'], ['aftermath', 'split.aftermath']];
      const formatBox = make('div', 'st-source st-split-format');
      formatBox.append(make('span', 'st-field-label', tx('split.format')));
      const formatSeg = make('div', 'st-seg st-seg-full');
      const setFormat = async key => {
        const from = typeNow();
        if (from === key) return;
        const cross = (from === 'aftermath') !== (key === 'aftermath');
        const other = { 'Top Half': 'Bottom Half', 'Bottom Half': 'Top Half' };
        const colorsOf = card.frames.filter(f => f.studioHalf)
          .map(f => [cross ? other[f.studioHalf] : f.studioHalf, (COLORS.find(([, en]) => String(f.name).startsWith(en)) || ['W'])[0]]);
        await switchTo(TYPES.find(t => t.key === key), true, undefined, colorsOf[0]?.[1] || currentColor());
        for (const [mask, letter] of colorsOf) await setHalf(mask, letter);
        if (cross) {
          ['title', 'mana', 'type', 'rules'].forEach(b => {
            const a = card.text[b], z = card.text[b + '2'];
            if (a && z) [a.text, z.text] = [z.text, a.text];
          });
          const first = card.artSource || '', second = card.art2Source || '';
          if (second) {
            card.art2Source = first; card.art2Rotate = 0; card.art2Fit = true;
            if (typeof uploadArt === 'function') uploadArt(second, 'autoFit');
          }
          if (typeof drawTextBuffer === 'function') drawTextBuffer();
          if (typeof drawCard === 'function') drawCard();
        }
        paint();
      };
      SPLIT_FORMATS.forEach(([key, label]) => {
        const b = make('button', 'st-seg-btn', tx(label));
        b.type = 'button';
        b.dataset.key = key;
        b.onclick = () => setFormat(key);
        formatSeg.append(b);
      });
      formatBox.append(formatSeg);
      halves.prepend(formatBox);
      const halfLabels = [];
      [['Top Half', 'half.right', 'half.top'], ['Bottom Half', 'half.left', 'half.bottom']].forEach(([mask, splitKey, afterKey]) => {
        const r = make('div', 'st-half-row');
        const name = make('span', 'st-half-name', tx(splitKey));
        halfLabels.push({ name, splitKey, afterKey, row: r });
        r.append(name);
        const sws = make('div', 'st-swatches');
        COLORS.forEach(([c, , it, hex]) => {
          const sw = make('button', 'st-swatch');
          sw.type = 'button';
          sw.title = it;
          sw.dataset.c = c;
          sw.dataset.half = mask;
          sw.style.setProperty('--sw', hex);
          sw.onclick = () => setHalf(mask, c);
          sws.append(sw);
        });
        r.append(sws);
        halves.append(r);
      });
      const halvesHint = make('p', 'st-extra-hint', tx('split.hint'));
      halves.append(halvesHint);
      // Etichette delle metà e suggerimento seguono il formato (destra/sinistra oppure in alto/in basso).
      paintHalves = k => {
        const after = k === 'aftermath';
        [...formatSeg.children].forEach(b => b.classList.toggle('st-on', b.dataset.key === k));
        halfLabels.forEach(({ name, splitKey, afterKey, row }) => {
          const label = tx(after ? afterKey : splitKey);
          name.textContent = label;
          row.querySelectorAll('.st-swatch').forEach(sw => sw.setAttribute('aria-label', label + ': ' + sw.title));
        });
        halvesHint.textContent = tx(after ? 'split.hintAftermath' : 'split.hint');
      };
      // Cornice automatica: è "Automatico" di Card Conjurer, portato in vista. Colore, corona e F/C seguono
      // costo di mana e tipo a ogni modifica del testo. Acceso di default; si spegne da solo se scegli una cornice a mano.
      const autoSel = $('#autoFrame');
      const autoRow = make('div', 'st-orow st-auto-row');
      const autoText = make('div', 'st-orow-text');
      autoText.append(make('span', 'st-orow-name', tx('auto.name')), make('span', 'st-orow-hint', tx('auto.hint')));
      const autoLab = make('label', 'checkbox-container input st-switch-only');
      const autoCb = make('input'); autoCb.type = 'checkbox'; autoCb.setAttribute('aria-label', tx('auto.name'));
      autoLab.append(autoCb, make('span', 'checkmark'));
      const autoCtrl = make('div', 'st-orow-ctrl'); autoCtrl.append(autoLab);
      autoRow.append(autoText, autoCtrl);
      function setAuto(on, quiet) {
        if (!autoSel || typeof setAutoFrame !== 'function') return;
        const want = on ? (autoSel.value !== 'false' ? autoSel.value : 'M15Regular-1') : 'false';
        if (autoSel.value === want && autoCb.checked === on) return;
        autoSel.value = want;
        setAutoFrame();
        autoCb.checked = on;
        if (!on && !quiet && typeof notify === 'function') notify(tx('auto.offManual'), 5);
      }
      autoCb.addEventListener('change', () => setAuto(autoCb.checked, true));
      if (autoSel) {
        // La riga "Cornice automatica" è stata tolta (richiesta di Gian, 2026-12-08): l'automatico resta spento, così
        // non cambia di nascosto la cornice mentre scrivi. Importa la usa ancora una volta sola per carta.
        if (autoSel.value !== 'false') setAuto(false, true);
        autoCb.checked = false;
        autoSel.addEventListener('change', () => { autoCb.checked = autoSel.value !== 'false'; });
        // Prima apertura con la carta vuota: una cornice subito (una volta, con lo stile normale), non un foglio bianco.
        document.addEventListener('studio-ready', () => {
          if (card.frames.length || typeof autoFrame !== 'function') return;
          const was = autoSel.value;
          autoSel.value = 'M15Regular-1';
          try { autoFrame(); } finally { autoSel.value = was; }
        });
        // Una cornice scelta a mano spegne l'automatico, altrimenti al prossimo tasto verrebbe rifatta.
        frameSec.addEventListener('click', e => {
          const add = e.target.closest('#addToFull, #addToRightHalf, #addToLeftHalf, #addToMiddleThird, button[onclick^="addToFull"], button[onclick*="addFrame"]');
          if (add && autoCb.checked) setAuto(false);
        }, true);
      }
      const firstBlock = frameSec.querySelector(':scope > .readable-background');
      if (firstBlock) firstBlock.before(box); else frameSec.prepend(box);
      paint();
      // Il tipo cambia anche dai menu originali: aggiorno quando cambiano i livelli.
      const list = $('#frame-list');
      if (list) new MutationObserver(() => setTimeout(paint, 0)).observe(list, { childList: true });
    })();

    /* --- Cornici aggiunte a mano ("Aggiungi alla carta"): Card Conjurer le mette in cima a tutti i livelli, sopra
       anche ai riquadri piccoli (F/C, soprannome, timbri: hanno "bounds"). La nuova cornice va subito sotto quei
       riquadri, così non li copre; un riquadro piccolo aggiunto resta in cima. Solo per le aggiunte a mano
       (loadingFrame vuoto), non per i livelli che Studio o un caricamento mettono al loro posto. --- */
    /* --- Testi disegnati uno alla volta: drawText di Card Conjurer è asincrono e usa tele condivise (riga,
       paragrafo); se ne parte un secondo mentre il primo aspetta, le righe si mescolano (lettere mancanti, visto
       sulle Stazioni dove import, altezze automatiche e spostamento delle aree ridisegnano quasi insieme).
       Se un disegno è in corso, il nuovo aspetta e ne parte uno solo alla fine, con i testi aggiornati. --- */
    if (typeof window.drawText === 'function' && !window.drawText.studioQueue) {
      const innerText = window.drawText;
      let running = null, again = false;
      const queued = function () {
        if (running) { again = true; return running; }
        running = (async () => {
          try {
            do { again = false; await innerText.apply(this, arguments); } while (again);
          } finally { running = null; }
        })();
        return running;
      };
      queued.studioQueue = true;
      window.drawText = queued;
    }

    if (typeof window.addFrame === 'function' && !window.addFrame.studioUnderPt) {
      const innerAdd = window.addFrame;
      const under = async function (additionalMasks, loadingFrame) {
        const before = card.frames.length;
        const r = await innerAdd.apply(this, arguments);
        if (loadingFrame || card.frames.length !== before + 1) return r;
        const added = card.frames[0];
        if (!added || added.bounds) return r;
        let n = 0;
        while (n + 1 < card.frames.length && card.frames[n + 1].bounds) n++;
        if (!n) return r;
        card.frames.splice(0, 1);
        card.frames.splice(n, 0, added);
        const list = $('#frame-list');
        if (list && list.children.length === card.frames.length) {
          const el = list.children[0];
          list.insertBefore(el, list.children[n + 1] || null);
        }
        if (typeof drawFrames === 'function') drawFrames();
        return r;
      };
      under.studioUnderPt = true;
      window.addFrame = under;
    }

    /* --- Prepare e Presagi: nome e tipo della seconda parte sono bianchi (barre scure); sulla cornice incolore le
       barre sono chiare, quindi neri. Conta la cornice più in alto che copre la seconda parte. --- */
    (() => {
      const list = $('#frame-list');
      if (!list) return;
      const fix = () => {
        if (!/^(prepare|omen)$/i.test(card.version || '') || !card.text) return;
        const covers = f => / Frame$/.test(f.name || '') && (!(f.masks || []).length || (f.masks || []).some(m => /Prepare|Omen|Right|Frame/.test(m.name || '')));
        const top = (card.frames || []).find(covers);
        if (!top) return;
        const want = /^Colorless/.test(top.name) ? 'black' : 'white';
        let changed = false;
        ['title2', 'type2'].forEach(k => {
          const a = card.text[k];
          if (a && (a.color === 'white' || a.color === 'black' || !a.color) && a.color !== want) { a.color = want; changed = true; }
        });
        if (changed && typeof drawTextBuffer === 'function') drawTextBuffer();
      };
      new MutationObserver(() => setTimeout(fix, 0)).observe(list, { childList: true });
      document.addEventListener('studio-ready', () => setTimeout(fix, 500));
    })();

    /* --- Aree di testo delle carte divise: due righe, destra e sinistra --- */
    (() => {
      const opts = $('#text-options');
      if (!opts) return;
      // Avventure (e Presagi): nomi italiani e, a schermo, prima le voci della creatura poi quelle dell'avventura.
      // Card Conjurer sceglie l'area dalla posizione della voce: l'ordine cambia solo con CSS "order", non nel DOM.
      const ADV_LABEL = { rules: 'adv.rules', rules2: 'adv.creatureRules', title2: 'adv.title', mana2: 'adv.mana', type2: 'adv.type' };
      const ADV_ORDER = { mana: 1, title: 2, type: 3, rules2: 4, pt: 5, title2: 6, mana2: 7, type2: 8, rules: 9 };
      const adventureChips = chips => {
        const keys = Object.keys(card.text || {});
        chips.forEach(ch => {
          if (ch.matches('.st-info-chip, .st-pw-chip')) { ch.style.order = ch.matches('.st-info-chip') ? '30' : '20'; return; }
          const key = keys[[...opts.children].indexOf(ch)];
          if (ADV_LABEL[key]) ch.textContent = tx(ADV_LABEL[key]);
          ch.style.order = String(ADV_ORDER[key] || 10);
        });
      };
      // Divise, Fuse, Aftermath: una sola fila come le altre carte (niente griglia a parte). Prima la metà che si
      // legge per prima (classica e Fuse: sinistra, aree "…2"; Aftermath: in alto, aree senza numero), poi l'altra,
      // con il lato nel nome: "Nome a sinistra", "Testo in basso"…
      const SPLIT_AREA = { mana: 'split.area.mana', title: 'split.area.title', type: 'split.area.type', rules: 'split.area.rules' };
      const splitChips = chips => {
        const keys = Object.keys(card.text || {});
        const after = /^aftermath/i.test(card.version || '');
        chips.forEach(ch => {
          if (ch.matches('.st-info-chip, .st-pw-chip')) { ch.style.order = ch.matches('.st-info-chip') ? '30' : '20'; return; }
          const key = keys[[...opts.children].indexOf(ch)] || '';
          const m = key.match(/^(mana|title|type|rules)(2?)$/);
          if (!m) { ch.style.order = '10'; if (key === 'reminder') ch.textContent = tx('ui.promemoria_fuse'); return; }
          const second = m[2] === '2';
          const side = after ? (second ? 'split.side.bottom' : 'split.side.top') : (second ? 'split.side.left' : 'split.side.right');
          const firstRead = after ? !second : second;
          ch.textContent = tx(side).replace('{area}', tx(SPLIT_AREA[m[1]]));
          ch.style.order = String((firstRead ? 0 : 4) + Object.keys(SPLIT_AREA).indexOf(m[1]) + 1);
        });
      };
      const tidy = () => {
        const chips = [...opts.querySelectorAll(':scope > .text-option')];
        if (/^adventure$/i.test(card.version || '')) { opts.classList.remove('st-split-opts'); adventureChips(chips); return; }
        opts.classList.remove('st-split-opts');
        if (/^(split|fuse|aftermath)/i.test(card.version || '')) { splitChips(chips); return; }
        chips.forEach(ch => { ch.style.order = ''; });
        // Stazioni: testo in alto, poi le fasce con la soglia (l'ultima è quella con la Forza/Costituzione).
        if (/^station/i.test(card.version || '')) {
          const keys = Object.keys(card.text || {});
          const ST = { ability0: 'station.area.text', ability1: 'station.area.first', ability2: 'station.area.last' };
          chips.forEach(ch => { const k = keys[[...opts.children].indexOf(ch)]; if (ST[k]) ch.textContent = tx(ST[k]); });
        }
      };
      new MutationObserver(() => setTimeout(tidy, 0)).observe(opts, { childList: true });
      tidy();
    })();

    /* --- Livelli: le parti della stessa cornice in una riga sola, apribile --- */
    (() => {
      const list = $('#frame-list');
      if (!list) return;
      const open = new Set();
      const partName = f => String(f.name || '');
      const IT = { White: 'bianca', Blue: 'blu', Black: 'nera', Red: 'rossa', Green: 'verde', Multicolored: 'multicolore', Artifact: 'artefatto', Land: 'terra', Colorless: 'incolore', Gold: 'oro' };
      const niceName = frameNameIt;
      let busy = false;
      const group = () => {
        if (busy) return;
        busy = true;
        const els = [...list.children];
        els.forEach(el => { el.classList.remove('st-grp-head', 'st-grp-member', 'st-grp-open'); el.querySelector('.st-grp-count')?.remove(); el.querySelector('.st-grp-label')?.remove(); });
        els.forEach((el, k) => { const f = card.frames[k], h = el.querySelector('h4:not(.frame-element-close)'); if (!f || !h) return; h.textContent = f.studioNickname ? tx('ui.barra_del_soprannome') : frameNameIt(f.name); });
        let i = 0;
        while (i < els.length) {
          const f = card.frames[i];
          if (!f) { i++; continue; }
          let j = i + 1;
          while (j < els.length && card.frames[j] && partName(card.frames[j]) === partName(f) && !card.frames[j].studioNickname && !f.studioNickname) j++;
          if (j - i > 1) {
            const key = partName(f) + '#' + i;
            const isOpen = open.has(key);
            const head = els[i];
            head.classList.add('st-grp-head');
            head.classList.toggle('st-grp-open', isOpen);
            head.dataset.grp = key;
            head.dataset.grpEnd = String(j);
            const label = head.querySelector('h4:not(.frame-element-close)');
            if (label) {
              const nice = make('span', 'st-grp-label', niceName(partName(f)));
              label.after(nice);
            }
            const count = make('button', 'st-grp-count', tx('layers.parts').replace('{n}', j - i));
            count.type = 'button';
            count.title = isOpen ? tx('ui.nascondi_le_parti') : tx('ui.mostra_le_singole_parti');
            count.onclick = e => { e.stopPropagation(); if (open.has(key)) open.delete(key); else open.add(key); group(); };
            const close = head.querySelector('.frame-element-close');
            (close || head).before(count);
            for (let k = i + 1; k < j; k++) { els[k].classList.add('st-grp-member'); els[k].classList.toggle('st-grp-open', isOpen); }
          }
          i = j;
        }
        busy = false;
      };
      // Con il gruppo chiuso, la X toglie tutta la cornice.
      list.addEventListener('click', e => {
        const x = e.target.closest('.frame-element-close');
        const head = x && x.closest('.st-grp-head');
        if (!head || head.classList.contains('st-grp-open')) return;
        e.stopPropagation();
        e.preventDefault();
        const start = [...list.children].indexOf(head), end = +head.dataset.grpEnd;
        for (let k = end - 1; k >= start; k--) { card.frames.splice(k, 1); list.children[k].remove(); }
        drawFrames();
        if (typeof bottomInfoEdited === 'function') bottomInfoEdited();
      }, true);
      let t = 0;
      new MutationObserver(() => { if (busy) return; clearTimeout(t); t = setTimeout(group, 60); }).observe(list, { childList: true });
      group();
    })();

    /* --- Avvisi: tradotti, piccoli e mai doppi --- */
    if (typeof window.notify === 'function' && !window.notify.studio) {
      const origNotify = window.notify;
      const tr = [
        [/^At this time, rotated set symbols and second pieces of art/i, tx('ui.carte_divise_la_seconda_illustrazione')],
        [/^At this time, adding the second piece of art/i, tx('ui.aftermath_la_seconda_illustrazione_meta')],
        [/^You must credit an artist before downloading/i, () => tx('note.artist')],
        [/^When you load a Planeswalker frame version/i, () => ''],
        [/^If you intend to add the color identity pips/i, () => ''],
        [/^When you load the Saga frame version/i, () => ''],
        [/^Dungeons should now be fully functional/i, () => ''],
        [/^For the large chaos icon, use \{planechase\}/i, () => ''],
        [/^You have exceeded your 5MB of local storage/i, () => tx('note.storage')],
        [/^(.*) failed to load\.$/i, m => tx('note.loadFail').replace('{name}', m[1])],
        [/^A script failed to load/i, () => tx('note.script')],
        [/^No cards? found for "(.*)" in (.*)\.?$/i, m => tx('note.noCard').replace('{name}', m[1]).replace('{lang}', m[2].replace(/\.$/, ''))],
        [/^No card found for (.*)$/i, m => tx('note.noCard').replace('{name}', m[1]).replace(' in {lang}', '')],
      ];
      const notifyIt = function (message = '', seconds) {
        let msg = String(message);
        for (const [re, to] of tr) { const m = msg.match(re); if (m) { msg = typeof to === 'function' ? to(m) : to; break; } }
        if (!msg) return; // avviso che in Studio non serve
        const box = document.querySelector('.notification-container');
        if (box && [...box.querySelectorAll('.notification h4')].some(h => h.textContent === msg)) return;
        return origNotify.call(this, msg, seconds);
      };
      notifyIt.studio = true;
      window.notify = notifyIt;
    }

    /* --- Stazioni (pacchetto preso da cardconjurer.app): i due strati di versionStation.js (riquadri colorati sotto la
       cornice, insegne e F/C sopra) vanno composti attorno alla cornice. Card Conjurer qui lo fa solo per i planeswalker. */
    (() => {
      if (typeof window.drawCard !== 'function' || window.drawCard.studioStation) return;
      const inner = window.drawCard;
      const rulesMask = new Image();
      rulesMask.src = '/img/frames/m15/regular/m15MaskRules.png';
      let baseCanvas = null;
      // Forma del riquadro del testo (maschera Rules) riempita col colore del riquadro della cornice.
      const rulesBase = () => {
        if (!rulesMask.complete || !rulesMask.naturalWidth) return null;
        const W = cardCanvas.width, H = cardCanvas.height;
        let rgb = '232,231,226';
        try {
          const d = frameCanvas.getContext('2d').getImageData(Math.round(frameCanvas.width * 0.5), Math.round(frameCanvas.height * 0.66), 1, 1).data;
          if (d[3] > 0) rgb = d[0] + ',' + d[1] + ',' + d[2];
        } catch (e) { /* tela non leggibile: colore di ripiego */ }
        if (!baseCanvas) baseCanvas = document.createElement('canvas');
        baseCanvas.width = W; baseCanvas.height = H;
        const b = baseCanvas.getContext('2d');
        b.drawImage(rulesMask, 0, 0, W, H);
        b.globalCompositeOperation = 'source-in';
        b.fillStyle = 'rgb(' + rgb + ')';
        b.fillRect(0, 0, W, H);
        return baseCanvas;
      };
      const drawStation = function () {
        const pre = typeof stationPreFrameCanvas !== 'undefined' ? stationPreFrameCanvas : null;
        const post = typeof stationPostFrameCanvas !== 'undefined' ? stationPostFrameCanvas : null;
        if (!/^station/i.test((typeof card !== 'undefined' && card.version) || '') || !pre || !post) return inner.apply(this, arguments);
        const ctx = cardContext, realDraw = ctx.drawImage;
        ctx.drawImage = function (img, ...a) {
          if (img === frameCanvas) {
            // Come sulla carta vera: sotto il riquadro del testo un fondo del suo stesso colore (l'illustrazione si
            // intravede appena), poi la cornice, poi le fasce delle soglie sopra (così hanno il loro scuro pieno).
            const base = rulesBase();
            if (base) { const g = this.globalAlpha; this.globalAlpha = 0.6; realDraw.call(this, base, 0, 0, cardCanvas.width, cardCanvas.height); this.globalAlpha = g; }
            // La cornice ha una fascia trasparente intorno alla finestra (sulla carta vera lì l'illustrazione continua):
            // con l'illustrazione solo nella finestra si vedrebbe il nero. Dietro a quello già disegnato
            // (destination-over) metto la stessa illustrazione ingrandita a tutta la carta; lo stacco resta sotto
            // la linea della finestra. Solo per le Stazioni normali.
            if (/^stationRegular$/i.test(card.version || '') && typeof art !== 'undefined' && art.naturalWidth > 1) {
              const W = cardCanvas.width, H = cardCanvas.height, k = Math.max(W / art.naturalWidth, H / art.naturalHeight);
              const dw = art.naturalWidth * k, dh = art.naturalHeight * k;
              this.save();
              this.globalCompositeOperation = 'destination-over';
              realDraw.call(this, art, (W - dw) / 2, (H - dh) / 2, dw, dh);
              this.restore();
            }
            realDraw.call(this, img, ...a);
            // Fasce di colore chiaro (incolori: #e6ecf2) sparirebbero sul riquadro chiaro: le scurisco in grigio.
            const hex = String(card.station?.squares?.[1]?.color || '').replace('#', '');
            const lum = /^[0-9a-f]{6}$/i.test(hex) ? (0.299 * parseInt(hex.slice(0, 2), 16) + 0.587 * parseInt(hex.slice(2, 4), 16) + 0.114 * parseInt(hex.slice(4, 6), 16)) / 255 : 0;
            const f = this.filter;
            if (lum > 0.6) this.filter = 'brightness(0.3)';
            realDraw.call(this, pre, 0, 0, cardCanvas.width, cardCanvas.height);
            this.filter = f;
            realDraw.call(this, post, 0, 0, cardCanvas.width, cardCanvas.height);
            return;
          }
          return realDraw.call(this, img, ...a);
        };
        try { return inner.apply(this, arguments); } finally { ctx.drawImage = realDraw; }
      };
      drawStation.studioStation = true;
      window.drawCard = drawStation;
    })();

    /* --- Dungeon: dalle stanze e dai loro collegamenti alla pianta di Card Conjurer (griglia di 16 × 19 celle; per
       ogni stanza "X,Y,larghezza,altezza,porte…" in #dungeon-input, porte = centro del passaggio sul lato inferiore,
       contato dalla X della stanza). Come sulle carte vere:
       - riga di una stanza = percorso più lungo dall'ingresso; una stanza che porta più in basso di una riga
         occupa anche le righe in mezzo (Oubliette in Tomb of Annihilation);
       - in ogni riga le stanze nuove si dividono lo spazio libero in parti uguali (16 → 8+8, 5+6+5), in ordine
         secondo la posizione delle stanze da cui si arriva, così i collegamenti non si incrociano;
       - porta a metà del tratto in comune con la stanza sotto (Goblin Lair → Dark Pool a 6,5);
       - altezza delle righe dal testo: una stanza sola a tutta larghezza con poco testo sta su una riga
         ("Yawning Portal   You gain 1 life."), le altre si dividono il resto in proporzione.
       window.__studioDungeonBuild(rooms) con rooms = [{ name, effect, to: [indici] }]. --- */
    (() => {
      const COLS = 16, ROWS = 19;
      const SEP = '{lns}{fontmplantin}{fontsize-8}', INLINE = '   {fontmplantin}{fontsize-8}';
      const plan = rooms => {
        const n = rooms.length;
        const to = rooms.map((r, i) => (r.to || []).filter(j => j !== i && j >= 0 && j < n));
        const hasEdges = to.some(t => t.length);
        const level = rooms.map((r, i) => hasEdges ? 0 : Math.floor(i / 3));
        if (hasEdges) for (let k = 0; k < n; k++) to.forEach((t, i) => t.forEach(j => { if (level[j] < level[i] + 1) level[j] = level[i] + 1; }));
        const maxLevel = Math.max(...level);
        const end = level.map((l, i) => to[i].length ? Math.max(l, Math.min(...to[i].map(j => level[j])) - 1) : l);
        const pos = rooms.map(() => null);
        for (let r = 0; r <= maxLevel; r++) {
          const fixed = rooms.map((x, i) => i).filter(i => pos[i] && level[i] < r && end[i] >= r).map(i => pos[i]);
          const fresh = rooms.map((x, i) => i).filter(i => level[i] === r);
          const center = i => { const from = rooms.map((x, k) => k).filter(k => to[k].includes(i) && pos[k]); return from.length ? from.reduce((a, k) => a + pos[k].x + pos[k].w / 2, 0) / from.length : i; };
          fresh.sort((a, b) => center(a) - center(b) || a - b);
          // spazi liberi della riga, da sinistra
          const segs = []; let x = 0;
          fixed.slice().sort((a, b) => a.x - b.x).forEach(f => { if (f.x > x) segs.push([x, f.x]); x = Math.max(x, f.x + f.w); });
          if (x < COLS) segs.push([x, COLS]);
          if (!segs.length || !fresh.length) continue;
          const total = segs.reduce((a, s) => a + s[1] - s[0], 0);
          let counts = segs.map(s => Math.max(fresh.length >= segs.length ? 1 : 0, Math.round(fresh.length * (s[1] - s[0]) / total)));
          while (counts.reduce((a, c) => a + c, 0) > fresh.length) counts[counts.indexOf(Math.max(...counts))]--;
          while (counts.reduce((a, c) => a + c, 0) < fresh.length) counts[counts.indexOf(Math.min(...counts))]++;
          let k = 0;
          segs.forEach((s, si) => {
            const m = counts[si]; if (!m) return;
            const W = s[1] - s[0], base = Math.floor(W / m); let extra = W - base * m;
            const widths = Array(m).fill(base);
            for (let q = Math.floor((m - 1) / 2); extra > 0; q = (q + 1) % m) { widths[q]++; extra--; }
            let cx = s[0];
            widths.forEach(w => { const i = fresh[k++]; pos[i] = { x: cx, w }; cx += w; });
          });
        }
        // altezze delle righe
        const need = i => {
          const w = pos[i].w, name = rooms[i].name || '', eff = rooms[i].effect || '';
          const nameLines = Math.max(1, Math.ceil(name.length / (w * 2.1)));
          const effLines = eff ? Math.ceil(eff.length / Math.max(4, w * 2.8)) : 0;
          return nameLines + effLines * 0.8 + 1.2;
        };
        const rowsInfo = [];
        for (let r = 0; r <= maxLevel; r++) {
          const own = rooms.map((x, i) => i).filter(i => pos[i] && level[i] === r && end[i] === r);
          const inline = own.length === 1 && pos[own[0]].w === COLS && (rooms[own[0]].name.length * 1.3 + (rooms[own[0]].effect || '').length) <= COLS * 2.6;
          rowsInfo.push({ inline, need: inline ? 2 : Math.max(3, ...own.map(need), 3) });
        }
        const inlineRows = rowsInfo.filter(x => x.inline).length;
        const free = Math.max(0, ROWS - inlineRows * 2);
        const sumNeed = rowsInfo.filter(x => !x.inline).reduce((a, x) => a + x.need, 0) || 1;
        // In proporzione al testo, ma smorzata: sulle carte vere le righe sono quasi uguali (il testo si adatta).
        const avg = sumNeed / Math.max(1, rowsInfo.filter(x => !x.inline).length);
        const weight = rowsInfo.map(x => x.inline ? 0 : 1 + 0.3 * (x.need / avg - 1));
        const sumW = weight.reduce((a, v) => a + v, 0) || 1;
        const raw = rowsInfo.map((x, i) => x.inline ? 2 : weight[i] * free / sumW);
        const hs = raw.map(v => Math.max(2, Math.floor(v)));
        let left = ROWS - hs.reduce((a, v) => a + v, 0);
        const order = raw.map((v, i) => [v - Math.floor(v), i]).filter(([, i]) => !rowsInfo[i].inline).sort((a, b) => b[0] - a[0]);
        for (let q = 0; left > 0 && order.length; q = (q + 1) % order.length) { hs[order[q][1]]++; left--; }
        for (let q = hs.length - 1; left < 0 && q >= 0; q--) while (left < 0 && hs[q] > 2) { hs[q]--; left++; }
        const top = []; hs.reduce((a, v, i) => (top[i] = a, a + v), 0);
        // stanze in ordine di lettura, con le porte
        const out = rooms.map((r, i) => i).filter(i => pos[i]).sort((a, b) => level[a] - level[b] || pos[a].x - pos[b].x).map(i => {
          const y = top[level[i]], h = top[end[i]] + hs[end[i]] - y;
          const doors = end[i] >= maxLevel ? [] : to[i].map(j => {
            if (!pos[j]) return pos[i].w / 2;
            const a = Math.max(pos[i].x, pos[j].x), b = Math.min(pos[i].x + pos[i].w, pos[j].x + pos[j].w);
            return b > a ? (a + b) / 2 - pos[i].x : pos[i].w / 2;
          });
          return { i, x: pos[i].x, y, w: pos[i].w, h, doors };
        });
        return out;
      };
      const build = rooms => {
        const input = document.querySelector('#dungeon-input');
        if (!input || typeof dungeonEdited !== 'function' || !rooms.length) return false;
        const placed = plan(rooms);
        input.value = placed.map(p => [p.x, p.y, p.w, p.h, ...new Set(p.doors.map(d => Math.round(d * 100) / 100))].join(',')).join('\n');
        card.studioDungeon = { rooms: rooms.map(r => ({ name: r.name, effect: r.effect, to: (r.to || []).slice() })), order: placed.map(p => p.i) };
        dungeonEdited();
        placed.forEach((p, k) => {
          const a = card.text?.['dungeonRoom' + (k + 1)];
          if (a) a.text = rooms[p.i].name + (p.h < 3 ? INLINE : SEP) + (rooms[p.i].effect || '');
        });
        if (typeof drawTextBuffer === 'function') drawTextBuffer();
        return true;
      };
      // versionDungeon.js si carica dopo il pacchetto: aspetto il campo delle stanze.
      window.__studioDungeonBuild = (rooms, tries = 0) => {
        if (build(rooms)) return;
        if (tries < 40) setTimeout(() => window.__studioDungeonBuild(rooms, tries + 1), 100);
      };
      window.__studioDungeonPlan = plan;
      // Card Conjurer non salva la pianta: al caricamento versionDungeon.js rimette quella di esempio (9 stanze).
      // Rifaccio quella della carta dalle stanze salvate in card.studioDungeon.
      document.addEventListener('studio-restored', () => {
        if (/^dungeon$/i.test(card.version || '') && card.studioDungeon?.rooms?.length) {
          // Nomi ed effetti come li ha lasciati l'utente (campi dungeonRoomN, nell'ordine della pianta).
          const { rooms, order = [] } = card.studioDungeon;
          order.forEach((i, k) => {
            const t = card.text?.['dungeonRoom' + (k + 1)]?.text;
            if (t == null || !rooms[i]) return;
            const p = String(t).split(/(?:\{lns\}| {3})\{fontmplantin\}\{fontsize-?[\d.]+\}/);
            rooms[i].name = p[0]; rooms[i].effect = p.slice(1).join('');
          });
          setTimeout(() => window.__studioDungeonBuild(rooms), 600);
        }
      });
    })();

    /* --- Stazioni: altezze calcolate dal testo. In alto il testo (con il promemoria), sotto le fasce delle soglie;
       ogni parte prende lo spazio che le serve e quello che avanza si divide in proporzione. Senza prima soglia
       la sua fascia sparisce e l'ultima parte subito sotto il testo. Le misure vanno nei campi nascosti della
       scheda Station di Card Conjurer, poi stationEdited() ridisegna fasce, insegne e Forza/Costituzione. --- */
    (() => {
      const meter = document.createElement('canvas').getContext('2d');
      const plain = s => String(s || '').replace(/\{(?:[wubrgcxsetq]|\d+|[wubrg]\/[wubrgp]|[2c]\/[wubrg])\}/gi, 'MM').replace(/\{[^}]*\}/g, '');
      // Altezza (px) che il testo occupa a dimensione piena in una larghezza data.
      const need = (area, widthPx) => {
        const raw = String(area?.text || '').trim();
        if (!raw) return 0;
        const fs = (area.size || 0.0295) * card.height;
        const name = card.text?.title?.text || '';
        const pars = raw.replace(/~/g, name).split(/\n|\{lineno\}|\{line\}/);
        let lines = 0;
        const base = area.font || 'mplantin';
        let italic = false;
        pars.forEach(par => {
          // Parola per parola, ognuna col suo font ({i}…{/i} = corsivo, mplantini), come fa Card Conjurer.
          let x = 0, n = 1;
          par.split(/(\{\/?i\}|\s+)/).forEach(tok => {
            if (tok === '{i}') { italic = true; return; }
            if (tok === '{/i}') { italic = false; return; }
            const w = plain(tok);
            if (!w) return;
            meter.font = fs + 'px ' + base + (italic && base === 'mplantin' ? 'i' : '');
            const ww = meter.measureText(/^\s+$/.test(tok) ? ' ' : w).width;
            if (/^\s+$/.test(tok)) { x += ww; return; }
            if (x > 0 && x + ww > widthPx) { n++; x = ww; } else x += ww;
          });
          lines += n;
        });
        return lines * fs + (pars.length - 1) * fs * 0.35;
      };
      let last = '';
      const layout = force => {
        const st = card.station, t = card.text;
        if (!/^station/i.test(card.version || '') || !st?.squares?.[1] || !t?.ability0 || typeof stationEdited !== 'function') return;
        const sig = [t.ability0.text, t.ability1?.text, t.ability2?.text, t.pt?.text, t.title?.text, t.mana?.text, card.width, card.height].join('\u0001');
        if (!force && sig === last) return;
        // Misuro solo con i font veri caricati: con quello di ripiego le righe vengono diverse.
        if (document.fonts && !(document.fonts.check('40px mplantin') && document.fonts.check('40px mplantini'))) return;
        last = sig;
        const H = card.height, W = card.width;
        const top = t.ability0.y * H;
        let floor = (st.importSettings?.versionOverrides?.[card.version]?.minDistanceFromBottom || st.minDistanceFromBottom || 150);
        if (card.margins) floor += 60;
        const bottom = H - scaleHeight(floor / 2100);
        const band = scaleHeight(190 / 2100); // l'insegna della soglia deve starci tutta
        const bandW = st.squares[1].width * 0.9;
        const hasPT = !!t.pt?.text?.trim();
        const pad = scaleHeight(30 / 2100);
        const has1 = !!String(t.ability1?.text || '').trim();
        let n0 = need(t.ability0, t.ability0.width * W) + pad;
        let n1 = has1 ? Math.max(band, need(t.ability1, bandW) / 0.9 + pad) : 0;
        let n2 = Math.max(band, need(t.ability2, bandW * (hasPT ? 0.865 : 1)) / 0.9 + pad);
        const k = (bottom - top) / (n0 + n1 + n2);
        [n0, n1, n2] = [n0 * k, n1 * k, n2 * k];
        // Se non ci sta tutto, rimpicciolisco tutte le parti allo stesso modo (righe e altezza di riga calano
        // insieme, quindi la scala del carattere è circa la radice di k). Non tocco una dimensione scelta a mano.
        ['ability0', 'ability1', 'ability2'].forEach(key => {
          const a = t[key];
          if (!a) return;
          const auto = k < 1 ? Math.round((a.size || 0.0295) * H * (Math.sqrt(k) - 1)) : 0;
          const cur = parseInt(a.fontSize || 0, 10);
          if (!cur || cur === a.studioAutoFont) { a.fontSize = auto; a.studioAutoFont = auto; }
        });
        t.ability0.height = n0 / H;
        const set = (id, v, prop = 'value') => { const el = document.querySelector(id); if (el) el[prop] = v; };
        const y1 = Math.round(top + n0 - scaleY(st.baseTextPositions?.ability1?.y ?? 0.7));
        set('#station-square-y', y1 - 76);
        set('#station-square-height-1', Math.round(n1));
        set('#station-disable-first-ability', !has1, 'checked');
        st.squares[1].y = y1;
        st.squares[1].height = Math.round(n1);
        st.disableFirstAbility = !has1;
        // Colore di insegne e riquadro F/C dal costo (Card Conjurer lo fa solo quando si modifica il costo).
        try { if (typeof updateBadgeImageFromMana === 'function') updateBadgeImageFromMana(); if (typeof updatePTImageFromMana === 'function') updatePTImageFromMana(); } catch (e) { /* immagini non pronte */ }
        try { stationEdited(); } catch (e) { /* scheda Station non ancora pronta */ }
        if (typeof drawTextBuffer === 'function') drawTextBuffer();
      };
      window.__studioStationLayout = layout;
      if (document.fonts) document.fonts.addEventListener('loadingdone', () => layout(true));
      // Insegne e riquadro F/C: se manca l'immagine del colore uso quella grigia (a.png), che c'è sempre.
      const fallback = () => {
        ['stationBadgeImage', 'stationPTImage'].forEach(n => {
          const img = window[n];
          if (!img || !img.src || !img.complete || img.naturalWidth || /\/a\.png$/.test(img.src)) return;
          img.addEventListener('load', () => { try { stationEdited(); } catch (e) { /* scheda non pronta */ } }, { once: true });
          img.src = img.src.replace(/\/[^/]+\.png$/, '/a.png');
        });
      };
      let timer = 0;
      const soon = () => { clearTimeout(timer); timer = setTimeout(() => layout(false), 120); };
      const wrap = () => {
        if (typeof window.textEdited !== 'function' || window.textEdited.studioStationLayout) return;
        const inner = window.textEdited;
        const w = function () { const r = inner.apply(this, arguments); if (/^station/i.test(card.version || '')) soon(); return r; };
        Object.assign(w, inner);
        w.studioStationLayout = true;
        window.textEdited = w;
      };
      wrap();
      // versionStation.js avvolge textEdited quando si carica: rimetto il mio giro sopra.
      setInterval(() => { if (/^station/i.test(card.version || '')) { wrap(); fallback(); soon(); } }, 1000);
    })();

    /* --- Carte divise e fuse: seconda illustrazione e simbolo ruotato --- */
    (() => {
      if (typeof window.drawCard !== 'function' || window.drawCard.studio) return;
      const HALF = 0.4562; // distanza tra le due metà (dal pacchetto Split)
      const isSplit = () => /^(split|fuse|aftermath)/i.test((typeof card !== 'undefined' && card.version) || '');
      const isAftermath = () => /^aftermath/i.test(card.version || '');
      const art2 = new Image();
      art2.crossOrigin = 'anonymous';
      let art2Src = '';
      // Aftermath: la seconda illustrazione è nella metà in basso, girata (finestra misurata sulla cornice).
      const box2 = () => isAftermath() ? { x: 0.552, y: 0.5629, width: 0.2813, height: 0.3495 } : { x: 0.158, y: 0.0534 + HALF, width: 0.3734, height: 0.3886 };
      const fit2 = () => {
        if (!art2.width) return;
        const b = box2();
        const rot = Number(card.art2Rotate) || 0;
        const sideways = Math.abs(rot) % 180 === 90;
        const w = sideways ? art2.height : art2.width, h = sideways ? art2.width : art2.height;
        const zoom = Math.max(scaleWidth(b.width) / w, scaleHeight(b.height) / h);
        card.art2Zoom = zoom;
        // posizione dell'angolo in alto a sinistra dell'immagine (prima della rotazione), centrata nel riquadro
        const cx = scaleX(b.x) + scaleWidth(b.width) / 2, cy = scaleY(b.y) + scaleHeight(b.height) / 2;
        const rad = rot * Math.PI / 180, iw = art2.width * zoom, ih = art2.height * zoom;
        const ox = -iw / 2, oy = -ih / 2;
        card.art2X = (cx + ox * Math.cos(rad) - oy * Math.sin(rad)) / card.width;
        card.art2Y = (cy + ox * Math.sin(rad) + oy * Math.cos(rad)) / card.height;
      };
      const ui = {};
      art2.onload = () => { if (card.art2Fit) { fit2(); card.art2Fit = false; } syncUi(); drawCard(); };
      const loadArt2 = src => { art2Src = src || ''; if (src) art2.src = src; else { art2.removeAttribute('src'); drawCard(); } };
      const origDraw = window.drawCard;
      const drawSplit = function () {
        const ctx = cardContext;
        if (!isSplit()) { if (ui.box) ui.box.hidden = true; return origDraw.apply(this, arguments); }
        if (ui.box) {
          ui.box.hidden = false;
          const after = isAftermath();
          if (ui.title) ui.title.textContent = tx(after ? 'art2.titleAftermath' : 'art2.title');
          if (ui.hint) ui.hint.textContent = tx(after ? 'art2.hintAftermath' : 'art2.hint');
        }
        if ((card.art2Source || '') !== art2Src) loadArt2(card.art2Source);
        const realDraw = ctx.drawImage;
        ctx.drawImage = function (img, ...a) {
          if (img === setSymbol && !isAftermath()) {
            // Simbolo ruotato in fondo alla riga del tipo di ogni metà.
            if (!setSymbol.width || !setSymbol.height) return;
            const hMax = scaleHeight(0.0286) * 1.05, wMax = scaleWidth(0.1);
            const z = Math.min(hMax / setSymbol.height, wMax / setSymbol.width);
            const w = setSymbol.width * z, h = setSymbol.height * z;
            const cx = scaleX(0.55) + scaleHeight(0.0286) / 2;
            [0, HALF].forEach(dy => {
              const top = scaleY(0.4381 + dy) - scaleWidth(0.5367);
              ctx.save();
              ctx.setTransform(1, 0, 0, 1, 0, 0);
              ctx.translate(cx, top + w / 2 + scaleHeight(0.012));
              ctx.rotate(-Math.PI / 2);
              realDraw.call(ctx, setSymbol, -w / 2, -h / 2, w, h);
              ctx.restore();
            });
            return;
          }
          realDraw.call(this, img, ...a);
          if (img === art && art2Src && art2.complete && art2.width) {
            const b = box2(), pad = 0.006;
            ctx.save();
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.beginPath();
            ctx.rect(scaleX(b.x - pad), scaleY(b.y - pad), scaleWidth(b.width + pad * 2), scaleHeight(b.height + pad * 2));
            ctx.clip();
            ctx.translate(card.art2X * card.width, card.art2Y * card.height);
            ctx.rotate((Number(card.art2Rotate) || 0) * Math.PI / 180);
            const z = Number(card.art2Zoom) || 1;
            realDraw.call(ctx, art2, 0, 0, art2.width * z, art2.height * z);
            ctx.restore();
          }
        };
        try { return origDraw.apply(this, arguments); } finally { ctx.drawImage = realDraw; }
      };
      drawSplit.studio = true;
      window.drawCard = drawSplit;

      // Pannello in Immagini
      const artSec = sec('art');
      if (!artSec) return;
      const box = make('div', 'readable-background st-art2');
      box.hidden = true;
      ui.box = box;
      ui.title = make('h2', 'st-sub', tx('art2.title'));
      ui.hint = make('p', 'st-extra-hint', tx('art2.hint'));
      box.append(ui.title, ui.hint);
      const file = make('input');
      file.type = 'file';
      file.accept = '.png,.svg,.jpg,.jpeg,.bmp,.webp';
      file.onchange = () => {
        const f = file.files && file.files[0];
        if (!f) return;
        const r = new FileReader();
        r.onload = () => { card.art2Source = r.result; card.art2Fit = true; card.art2Rotate = card.art2Rotate || 0; drawCard(); };
        r.readAsDataURL(f);
      };
      const urlRow = make('div', 'st-art2-url');
      const url = make('input', 'input');
      url.type = 'url';
      url.placeholder = tx('ui.oppure_incolla_un_indirizzo_url');
      url.onkeydown = e => { if (e.key === 'Enter' && url.value.trim()) { e.preventDefault(); card.art2Source = url.value.trim(); card.art2Fit = true; drawCard(); } };
      urlRow.append(url);
      const grid = make('div', 'st-art2-grid');
      const num = (label, get, set, step = 1) => {
        const l = make('label', 'st-lab');
        const i = make('input', 'input');
        i.type = 'number';
        i.step = step;
        i.oninput = () => { set(parseFloat(i.value) || 0); drawCard(); };
        l.append(make('span', null, label), i);
        grid.append(l);
        return () => { i.value = get(); };
      };
      const fills = [
        num('X', () => Math.round((card.art2X || 0) * card.width), v => { card.art2X = v / card.width; }),
        num('Y', () => Math.round((card.art2Y || 0) * card.height), v => { card.art2Y = v / card.height; }),
        num(tx('ui.scala_2'), () => ((card.art2Zoom || 1) * 100).toFixed(1), v => { card.art2Zoom = v / 100; }, 0.1),
        num(tx('ui.rotazione'), () => card.art2Rotate || 0, v => { card.art2Rotate = v; }),
      ];
      const syncUi = () => fills.forEach(f => f());
      const actions = make('div', 'st-art2-actions');
      const fitBtn = make('button', 'st-small-btn', tx('ui.adatta_alla_meta'));
      fitBtn.type = 'button';
      fitBtn.onclick = () => { fit2(); syncUi(); drawCard(); };
      const rotBtn = make('button', 'st-small-btn', tx('ui.gira_di_90'));
      rotBtn.type = 'button';
      rotBtn.onclick = () => { card.art2Rotate = (((Number(card.art2Rotate) || 0) - 90) % 360); fit2(); syncUi(); drawCard(); };
      const offBtn = make('button', 'st-small-btn st-danger-btn', tx('ui.togli'));
      offBtn.type = 'button';
      offBtn.onclick = () => { card.art2Source = ''; drawCard(); };
      actions.append(fitBtn, rotBtn, offBtn);
      const foreground = addOverframe({
        artwork: art2,
        storage: 'studioOverframeSecond',
        placement: () => ({ x: card.art2X * card.width, y: card.art2Y * card.height, angle: card.art2Rotate, zoom: card.art2Zoom || 1 }),
        enabled: () => isSplit() && !!card.art2Source,
        filters: () => false,
      });
      box.append(file, urlRow, actions, grid, foreground);
      artSec.append(box);
      syncUi();
      drawCard();
    })();

    /* --- Scheda Immagini: stesso schema per illustrazione, simbolo e filigrana ---
       Titolo con "Rimuovi", scelta della fonte (Cartella / URL / ...), cursori, avanzate in Altre opzioni.
       Gli elementi originali vengono spostati, mai ricreati; quelli non usati restano in un contenitore nascosto. */
    (() => {
      const W = () => (typeof card !== 'undefined' && card.width) || 1500;
      const H = () => (typeof card !== 'undefined' && card.height) || 2100;
      const sliders = [];
      const syncSliders = () => sliders.forEach(f => f());
      const holderOf = secEl => { let h = secEl.querySelector(':scope > .st-holder'); if (!h) { h = make('div', 'st-holder'); h.hidden = true; secEl.append(h); } return h; };
      const withEnh = el => { if (!el) return []; const n = el.nextElementSibling; return n && /st-select|st-color/.test(n.className) ? [el, n] : [el]; };
      const head = (title, removeBtn) => {
        const h = make('div', 'st-ihead');
        h.append(make('h2', 'st-sub', title));
        if (removeBtn) { removeBtn.className = 'st-link-danger'; h.append(removeBtn); }
        return h;
      };
      const orow = (name, hint, ...ctrls) => {
        const r = make('div', 'st-orow');
        const t = make('div', 'st-orow-text');
        t.append(make('span', 'st-orow-name', name));
        if (hint) t.append(make('span', 'st-orow-hint', hint));
        const c = make('div', 'st-orow-ctrl');
        ctrls.flat().filter(Boolean).forEach(x => c.append(x));
        r.append(t, c);
        return r;
      };
      const switchOf = inp => {
        const lab = inp && inp.closest('label');
        if (!lab) return null;
        [...lab.childNodes].forEach(n => { if (n.nodeType === 3) n.textContent = ''; });
        lab.classList.add('st-switch-only');
        return lab;
      };
      const slider = (label, num, min, max, step = 1) => {
        if (!num) return null;
        const r = make('div', 'st-srow');
        const lab = make('label', 'st-srow-label', label);
        const range = make('input', 'input st-range');
        range.type = 'range';
        range.step = step;
        const bounds = () => { range.min = typeof min === 'function' ? min() : min; const mx = typeof max === 'function' ? max() : max; const v = parseFloat(num.value) || 0; range.max = v > mx ? Math.ceil(v * 1.25) : mx; };
        bounds();
        num.classList.add('st-srow-num');
        num.closest('label.st-lab')?.classList.add('st-gone');
        range.oninput = () => { num.value = range.value; fire(num, 'input'); };
        const sync = () => { if (document.activeElement !== range) { bounds(); range.value = num.value; } };
        num.addEventListener('input', sync);
        sliders.push(sync);
        r.append(lab, range, num);
        sync();
        return r;
      };
      const source = (key, options) => {
        const wrap = make('div', 'st-source');
        const seg = make('div', 'st-seg st-seg-full');
        const panels = make('div', 'st-source-panels');
        let saved = null;
        try { saved = localStorage.getItem('studio-src-' + key); } catch (e) { /* ignora */ }
        const pick = name => {
          options.forEach(o => { const on = o.name === name; o.btn.classList.toggle('st-on', on); o.panel.hidden = !on; });
          try { localStorage.setItem('studio-src-' + key, name); } catch (e) { /* ignora */ }
        };
        options.forEach(o => {
          o.btn = make('button', 'st-seg-btn', o.name);
          o.btn.type = 'button';
          o.btn.onclick = () => pick(o.name);
          seg.append(o.btn);
          o.panel = make('div', 'st-source-panel');
          o.nodes.flat().filter(Boolean).forEach(n => o.panel.append(n));
          panels.append(o.panel);
        });
        wrap.append(seg, panels);
        pick(options.some(o => o.name === saved) ? saved : options[0].name);
        return wrap;
      };
      const rebuild = (secEl, parts, advanced) => {
        const holder = holderOf(secEl);
        const details = secEl.querySelector(':scope > details.st-more');
        const body = details && details.querySelector('.st-more-body');
        // Tutto quello che c'era (tranne titolo, Altre opzioni e pannelli nostri) va nel contenitore nascosto.
        [...secEl.children].forEach(c => { if (c !== details && c !== holder && !c.classList.contains('st-art2') && !c.classList.contains('st-keep')) holder.append(c); });
        if (body) { [...body.children].forEach(c => holder.append(c)); advanced.flat().filter(Boolean).forEach(n => body.append(n)); body.classList.add('st-orows'); }
        const main = make('div', 'readable-background st-ibox st-keep');
        parts.flat().filter(Boolean).forEach(n => main.append(n));
        secEl.insertBefore(main, details || holder);
        if (details && !body.childElementCount) details.hidden = true;
      };
      const $in = (secEl, sel) => secEl.querySelector(sel);
      // Al posto del vecchio blocco "Dove trovo il codice" (lungo e in parte in inglese): una riga sotto il campo.
      const miniHelp = (h, bodyEl) => {
        h.classList.add('st-gone');
        if (bodyEl) bodyEl.classList.add('st-gone');
        return make('p', 'st-field-hint', tx('setfind.hint'));
      };
      const urlField = (inp, ph) => { if (!inp) return null; inp.placeholder = ph; inp.classList.remove('margin-bottom'); const w = make('div', 'st-url'); w.append(inp, make('span', 'st-url-hint', tx('ui.premi_invio_per_caricare'))); inp.addEventListener('keydown', e => { if (e.key === 'Enter') inp.blur(); }); return w; };
      const smallBtn = (el, text) => { if (!el) return null; el.className = 'st-small-btn'; if (text) el.textContent = text; return el; };

      /* Ricerca dell'espansione per nome o codice (elenco locale studio/sets.json, da aggiorna-espansioni.sh).
         Scrivi "machine" o "mom": compare l'elenco, frecce e Invio per scegliere, il codice va nel campo. */
      // Aggiornamenti: al massimo una volta al giorno Studio chiede a Scryfall l'elenco nuovo e lo tiene in localStorage;
      // senza internet resta l'ultimo elenco salvato o quello del file locale.
      let setsData = null;
      const SETS_KEY = 'studio-sets-cache', DAY = 864e5, SKIP_TYPES = ['token', 'memorabilia', 'minigame', 'vanguard'];
      const readCache = () => { try { return JSON.parse(localStorage.getItem(SETS_KEY) || 'null'); } catch (e) { return null; } };
      const refreshSets = async base => {
        const cache = readCache();
        if (cache && Date.now() - cache.t < DAY) return null;
        try {
          const r = await fetch('https://api.scryfall.com/sets', { headers: { Accept: 'application/json' } });
          if (!r.ok) return null;
          const local = new Map(base.map(s => [s.c, s.l]));
          const rows = (await r.json()).data.filter(s => !SKIP_TYPES.includes(s.set_type)).map(s => {
            const c = s.code.toLowerCase();
            return { c, n: s.name, y: (s.released_at || '').slice(0, 4), t: s.set_type || '', l: local.get(c) || 0 };
          }).sort((a, b) => b.y.localeCompare(a.y));
          try { localStorage.setItem(SETS_KEY, JSON.stringify({ t: Date.now(), rows })); } catch (e) { /* memoria piena: resta il file */ }
          return rows;
        } catch (e) { return null; }
      };
      const loadSets = () => setsData || (setsData = (async () => {
        let base = [];
        try { base = await (await fetch('/studio/sets.json')).json(); } catch (e) { /* ignora */ }
        const cache = readCache();
        const rows = cache && cache.rows && cache.rows.length >= base.length ? cache.rows : base;
        refreshSets(base).then(fresh => { if (fresh && fresh.length) setsData = Promise.resolve(fresh); });
        return rows;
      })());
      const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      /* Casella con suggerimenti, usata per le espansioni e per i nomi delle carte.
         query(q) restituisce [{ name, meta, value, remote, title }]; frecce e Invio scelgono, Esc chiude. */
      const finder = (inp, { query, minChars = 2, delay = 0, onPick, emptyText, skipFocusIf }) => {
        if (!inp || inp.dataset.stFinder) return;
        inp.dataset.stFinder = '1';
        inp.setAttribute('role', 'combobox');
        inp.setAttribute('aria-autocomplete', 'list');
        inp.setAttribute('aria-expanded', 'false');
        inp.autocomplete = 'off';
        let items = [], active = -1, token = 0, timer = 0;
        const pick = r => { closePop(); onPick(r); };
        const paint = () => items.forEach((it, i) => { it.classList.toggle('st-active', i === active); if (i === active) { it.scrollIntoView({ block: 'nearest' }); inp.setAttribute('aria-activedescendant', it.id); } });
        const render = (rows, message) => {
          const pop = make('div', 'st-pop st-menu st-setfind');
          const list = make('div', 'st-menu-list');
          list.setAttribute('role', 'listbox');
          list.id = 'st-setfind-list';
          pop.append(list);
          items = [];
          rows.forEach((r, i) => {
            const it = make('div', 'st-menu-item st-setfind-item');
            it.id = 'st-setfind-' + i;
            it.setAttribute('role', 'option');
            it.append(make('span', 'st-setfind-name', r.name));
            if (r.meta) it.append(r.meta);
            if (r.remote) it.classList.add('st-setfind-remote');
            if (r.title) it.title = r.title;
            it.addEventListener('mousedown', e => { e.preventDefault(); pick(r); });
            it._row = r;
            list.append(it);
            items.push(it);
          });
          if (!items.length) list.append(make('div', 'st-menu-empty', message || emptyText));
          active = items.length ? 0 : -1;
          showPop(pop, inp, 300);
          inp.setAttribute('aria-controls', list.id);
          paint();
        };
        const run = async () => {
          const my = ++token;
          const q = inp.value.trim();
          if (q.length < minChars) { if (openPop && openPop.anchor === inp) closePop(); return; }
          let rows, message;
          try { rows = await query(q); } catch (e) { rows = []; message = e && e.message; }
          if (my !== token || document.activeElement !== inp) return;
          render(rows, message);
        };
        const search = () => { clearTimeout(timer); timer = delay ? setTimeout(run, delay) : (run(), 0); };
        inp.addEventListener('input', e => { if (e.isTrusted) search(); });
        inp.addEventListener('focus', () => { const v = inp.value.trim(); if (v.length >= minChars && !(skipFocusIf && skipFocusIf(v))) search(); });
        inp.addEventListener('blur', () => { clearTimeout(timer); token++; });
        inp.addEventListener('keydown', e => {
          const isOpen = openPop && openPop.anchor === inp;
          if (!isOpen) { if (e.key === 'ArrowDown' && inp.value.trim().length >= minChars) { e.preventDefault(); search(); } else if (e.key === 'Enter') { clearTimeout(timer); token++; } return; }
          if (e.key === 'ArrowDown') { e.preventDefault(); active = Math.min(items.length - 1, active + 1); paint(); }
          else if (e.key === 'ArrowUp') { e.preventDefault(); active = Math.max(0, active - 1); paint(); }
          else if (e.key === 'Enter' && items[active]) { e.preventDefault(); e.stopImmediatePropagation(); pick(items[active]._row); }
          else if (e.key === 'Escape') { e.preventDefault(); closePop(); }
        }, true);
      };
      window.__studioFinder = finder; // usato anche dai Mazzi nella libreria
      const setFinder =(inp, upper, markLocal) => finder(inp, {
        emptyText: tx('setfind.none'),
        skipFocusIf: v => /^[a-z0-9]{2,6}$/i.test(v),
        onPick: r => { inp.value = upper ? r.value.toUpperCase() : r.value; fire(inp, 'input', 'change'); },
        query: async raw => {
          const q = fold(raw);
          const all = await loadSets();
          const scored = [];
          all.forEach(s => {
            const code = s.c, name = fold(s.n);
            const score = code === q ? 0 : code.startsWith(q) ? 1 : name.startsWith(q) ? 2 : name.includes(' ' + q) ? 3 : name.includes(q) ? 4 : -1;
            if (score >= 0) scored.push([score + (markLocal && !s.l ? 0.5 : 0), s]);
          });
          const main = s => (/^(expansion|core|masters|draft_innovation|commander)$/.test(s.t) ? 0 : 1);
          scored.sort((a, b) => a[0] - b[0] || main(a[1]) - main(b[1]) || a[1].n.length - b[1].n.length || b[1].y.localeCompare(a[1].y));
          return scored.slice(0, 12).map(([, s]) => {
            const meta = make('span', 'st-setfind-meta');
            meta.append(make('span', 'st-setfind-code', s.c.toUpperCase()), document.createTextNode(s.y ? ' · ' + s.y : ''));
            const remote = markLocal && !s.l;
            return { name: s.n, value: s.c, meta, remote, title: remote ? tx('setfind.online') : '' };
          });
        },
      });

      /* Nomi delle carte: suggerimenti dall'autocompletamento di Scryfall, mentre scrivi.
         Una richiesta solo dopo una pausa di 300 ms, risposte già viste tenute in memoria. */
      const nameCache = new Map();
      let nameAbort = null;
      const cardNameFinder = inp => finder(inp, {
        delay: 300,
        emptyText: tx('cardfind.none'),
        onPick: r => { inp.value = r.value; fire(inp, 'input', 'change'); },
        query: async raw => {
          const key = raw.toLowerCase();
          if (!nameCache.has(key)) {
            if (nameAbort) nameAbort.abort();
            nameAbort = new AbortController();
            // Due richieste: le carte normali e poi quelle "extra" (pedine, emblemi, ma anche stampe speciali con
            // nomi come "X // Y // X"). Prima le normali, così la prima voce resta la carta vera.
            const ask = extras => fetch('https://api.scryfall.com/cards/autocomplete?' + (extras ? 'include_extras=true&' : '') + 'q=' + encodeURIComponent(raw), { headers: { Accept: 'application/json' }, signal: nameAbort.signal })
              .then(r => { if (!r.ok) throw new Error(tx('cardfind.offline')); return r.json(); }).then(d => d.data || []);
            let normal, extra;
            try { [normal, extra] = await Promise.all([ask(false), ask(true).catch(() => [])]); }
            catch (e) { if (e.name === 'AbortError') return []; throw new Error(tx('cardfind.offline')); }
            nameCache.set(key, [...normal, ...extra.filter(n => !normal.includes(n))]);
          }
          // Il nome uguale a quello scritto per primo ("Soldier", pedina, prima di "Soldier On"); in fondo le carte
          // reversibili con una faccia ripetuta ("X // Y // X"), che Scryfall mette prima della carta vera "X // Y".
          const repeated = n => { const f = n.toLowerCase().split(' // '); return new Set(f).size < f.length; };
          const rank = n => (n.toLowerCase() === key ? 0 : 1) + (repeated(n) ? 2 : 0);
          const list = [...nameCache.get(key)].map((n, i) => [rank(n), i, n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
          return list.slice(0, 12).map(n => ({ name: n, value: n }));
        },
      });

      /* Illustrazione */
      const art = sec('art');
      if (art && !art.dataset.stImg) {
        art.dataset.stImg = '1';
        const drop = $in(art, '.drop-area');
        const url = $in(art, 'input[type=url]');
        const auto = $('#art-update-autofit');
        const nameI = $('#art-name'), idx = $('#art-index'), artist = $('#art-artist');
        const removeBtn = $in(art, 'button[onclick^="uploadArt(blank"]');
        const fitBtn = smallBtn($in(art, 'button[onclick^="autoFitArt"]'), tx('ui.adatta_alla_cornice'));
        const tip = $in(art, '.st-tip');
        if (nameI) nameI.placeholder = tx('ui.nome_della_carta_in_inglese');
        cardNameFinder(nameI);
        cardNameFinder($('#import-name')); // anche "Importa una carta esistente" nel pannello Apri
        const byName = make('div', 'st-byname');
        if (nameI) byName.append(nameI);
        if (idx) { const l = make('div', 'st-field-label', tx('ui.versione')); byName.append(l, ...withEnh(idx)); }
        const autoRow = auto ? orow(tx('ui.adatta_alla_cornice'), tx('ui.quando_carichi_un_immagine'), switchOf(auto)) : null;
        const pos = make('div', 'st-sliders');
        pos.append(...[
          slider('X', $('#art-x'), () => -W(), () => W()),
          slider('Y', $('#art-y'), () => -H(), () => H()),
          slider(tx('ui.scala_2'), $('#art-zoom'), 1, 400, 0.1),
          slider(tx('ui.rotazione'), $('#art-rotate'), -180, 180),
        ].filter(Boolean));
        const posHead = make('div', 'st-ihead st-ihead-sm');
        posHead.append(make('h5', 'input-description', tx('ui.posizione_e_dimensione')));
        if (fitBtn) posHead.append(fitBtn);
        const artistRow = artist ? (() => { const w = make('label', 'st-lab st-lab-full'); w.append(make('span', null, tx('ui.artista')), artist); return w; })() : null;
        rebuild(art, [
          head(tx('ui.illustrazione'), removeBtn),
          source('art', [
            { name: tx('ui.cartella'), nodes: [drop] },
            { name: tx('ui.url'), nodes: [urlField(url, tx('ui.incolla_l_indirizzo_dell_immagine_2'))] },
            { name: tx('ui.carta_esistente'), nodes: [byName] },
          ]),
          autoRow, posHead, pos, tip, artistRow, addOverframe(),
        ], [
          orow(tx('ui.bianco_e_nero'), null, switchOf($('#grayscale-art'))),
          orow(tx('ui.mostra_le_guide'), tx('ui.testi_illustrazione_e_simboli'), switchOf($('#show-guidelines-2'))),
        ]);
      }

      /* Simbolo dell'espansione */
      const sym = sec('setSymbol');
      if (sym && !sym.dataset.stImg) {
        sym.dataset.stImg = '1';
        const drop = $in(sym, '.drop-area');
        const url = $in(sym, 'input[type=url]');
        const code = $('#set-symbol-code'), rarity = $('#set-symbol-rarity');
        const help = $in(sym, 'h5.collapsible');
        const helpBody = help && help.nextElementSibling;
        const removeBtn = $in(sym, 'button[onclick^="uploadSetSymbol(blank"]');
        const resetBtn = smallBtn($in(sym, 'button[onclick^="resetSetSymbol"]'), tx('ui.rimetti_al_suo_posto'));
        const srcSel = $('#set-symbol-source');
        const codeBox = make('div', 'st-code-box');
        if (code) { code.placeholder = tx('setfind.placeholder.symbol'); codeBox.append(code); setFinder(code, true, true); }
        let rarityChips = null;
        if (rarity) {
          rarityChips = make('div', 'st-chips');
          const opts = [['c', tx('ui.comune')], ['u', tx('ui.non_comune')], ['r', tx('ui.rara')], ['m', tx('ui.mitica')]];
          const paint = () => rarityChips.querySelectorAll('button').forEach(b => b.classList.toggle('st-on', b.dataset.r === (rarity.value || '').trim().toLowerCase()));
          opts.forEach(([r, t]) => {
            const b = make('button', 'st-chip', t);
            b.type = 'button';
            b.dataset.r = r;
            b.onclick = () => { rarity.value = r; fire(rarity, 'input'); fire(rarity, 'change'); paint(); };
            rarityChips.append(b);
          });
          rarity.addEventListener('input', paint);
          paint();
          holderOf(sym).append(rarity);
        }
        const helpWrap = help ? miniHelp(help, helpBody) : null;
        const pos = make('div', 'st-sliders');
        pos.append(...[
          slider('X', $('#setSymbol-x'), 0, () => W()),
          slider('Y', $('#setSymbol-y'), 0, () => H()),
          slider(tx('ui.scala_2'), $('#setSymbol-zoom'), 1, 300, 0.1),
        ].filter(Boolean));
        const posHead = make('div', 'st-ihead st-ihead-sm');
        posHead.append(make('h5', 'input-description', tx('ui.posizione_e_dimensione')));
        if (resetBtn) posHead.append(resetBtn);
        rebuild(sym, [
          head(tx('ui.simbolo_dell_espansione'), removeBtn),
          source('setSymbol', [
            { name: tx('ui.codice'), nodes: [codeBox, helpWrap, rarityChips] },
            { name: tx('ui.cartella'), nodes: [drop] },
            { name: tx('ui.url'), nodes: [urlField(url, tx('ui.incolla_l_indirizzo_del_simbolo'))] },
          ]),
        ], [
          posHead, pos,
        ]);
        // Opzioni fisse invece che da scegliere:
        // - "Ricorda codice/URL" spenti: la carta in uso si salva già da sola, e una carta importata porta il suo simbolo;
        // - la fonte si sceglie da sola: Card Conjurer se ha il simbolo, altrimenti Hexproof (da internet).
        ['#lockSetSymbolCode', '#lockSetSymbolURL'].forEach(id => { const el = $(id); if (el) { el.checked = false; holderOf(sym).append(el.closest('label') || el); } });
        try { localStorage.setItem('lockSetSymbolCode', ''); localStorage.setItem('lockSetSymbolURL', ''); } catch (e) { /* ignora */ }
        if (srcSel) holderOf(sym).append(...withEnh(srcSel));
        if (srcSel && typeof window.fetchSetSymbol === 'function' && !window.fetchSetSymbol.studio) {
          const origFetch = window.fetchSetSymbol;
          let localCodes = null;
          loadSets().then(all => { localCodes = new Set(all.filter(x => x.l).map(x => x.c)); });
          const known = new Set(['sld', 'a22', 'a23', 'j22', 'cc', 'logan', 'joe']);
          const auto = function () {
            const c = String(($('#set-symbol-code') || {}).value || '').trim().toLowerCase();
            // Codice e rarità vanno nella carta: dopo una ricarica il campo li mostra di nuovo.
            try { card.studioSetCode = ($('#set-symbol-code') || {}).value || ''; card.studioSetRarity = ($('#set-symbol-rarity') || {}).value || ''; } catch (e) { /* ignora */ }
            const remote = c && localCodes && !localCodes.has(c) && !known.has(c) && !(typeof setSymbolAliases !== 'undefined' && setSymbolAliases.has(c));
            srcSel.value = remote ? 'hexproof' : 'cardconjurer';
            const r = origFetch.apply(this, arguments);
            if (remote) scryfallFallback(c, String(($('#set-symbol-rarity') || {}).value || 'c').trim().toLowerCase().charAt(0) || 'c');
            return r;
          };
          // Espansioni troppo nuove per Hexproof: risponde col logo generico "M" (svg 54.164 × 52.799). Allora prendo
          // l'icona di Scryfall (nera, una sola) e la coloro come i simboli stampati: comune nera con bordo bianco,
          // non comune argento, rara oro, mitica arancio, con bordo nero.
          const generic = new Map();
          const RARITY = { c: ['#1a1a1a', '#1a1a1a', '#fff'], u: ['#5f6f79', '#d7e3ea', '#000'], r: ['#7d5d1c', '#e8c97c', '#000'], m: ['#a3240e', '#f7941d', '#000'] };
          const scryfallFallback = async (setCode, rar) => {
            try {
              if (!generic.has(setCode)) {
                const h = await fetch('https://api.hexproof.io/symbols/set/' + setCode + '/c');
                const txt = h.ok ? await h.text() : '';
                generic.set(setCode, !h.ok || /width="54\.164"/.test(txt));
              }
              if (!generic.get(setCode)) return;
              const res = await fetch('https://svgs.scryfall.io/sets/' + encodeURIComponent(setCode) + '.svg');
              if (!res.ok) return;
              const doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml');
              const root = doc.documentElement;
              if (!root || root.nodeName !== 'svg') return;
              let vb = (root.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
              if (vb.length !== 4 || vb.some(isNaN)) vb = [0, 0, parseFloat(root.getAttribute('width')) || 32, parseFloat(root.getAttribute('height')) || 32];
              root.querySelectorAll('[fill]').forEach(el => el.removeAttribute('fill'));
              const inner = [...root.childNodes].map(n => new XMLSerializer().serializeToString(n)).join('');
              const [a, b, line] = RARITY[rar] || RARITY.c;
              const sw = Math.max(vb[2], vb[3]) * 0.06, pad = sw;
              const svg = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="' + (vb[0] - pad) + ' ' + (vb[1] - pad) + ' ' + (vb[2] + 2 * pad) + ' ' + (vb[3] + 2 * pad) + '" width="' + Math.round((vb[2] + 2 * pad) * 8) + '" height="' + Math.round((vb[3] + 2 * pad) * 8) + '">'
                + '<defs><linearGradient id="st-g" gradientUnits="userSpaceOnUse" x1="0" y1="' + vb[1] + '" x2="0" y2="' + (vb[1] + vb[3]) + '"><stop offset="0" stop-color="' + b + '"/><stop offset="1" stop-color="' + a + '"/></linearGradient>'
                + '<g id="st-s">' + inner + '</g></defs>'
                + '<use xlink:href="#st-s" href="#st-s" fill="' + line + '" stroke="' + line + '" stroke-width="' + sw + '" stroke-linejoin="round"/>'
                + '<use xlink:href="#st-s" href="#st-s" fill="url(#st-g)"/></svg>';
              // Il codice potrebbe essere cambiato nel frattempo.
              if (String(($('#set-symbol-code') || {}).value || '').trim().toLowerCase() !== setCode) return;
              if (typeof uploadSetSymbol === 'function') uploadSetSymbol('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), 'resetSetSymbol');
            } catch (e) { /* senza rete resta il simbolo di Hexproof */ }
          };
          auto.studio = true;
          window.fetchSetSymbol = auto;
          if (code) code.setAttribute('onchange', 'fetchSetSymbol();');
          document.addEventListener('studio-restored', () => {
            if (code && card.studioSetCode && !code.value) code.value = card.studioSetCode;
            const r = $('#set-symbol-rarity');
            if (r && card.studioSetRarity) { r.value = card.studioSetRarity; fire(r, 'input'); }
          });
        }
      }

      /* Filigrana */
      const wm = sec('watermark');
      if (wm && !wm.dataset.stImg) {
        wm.dataset.stImg = '1';
        const drop = $in(wm, '.drop-area');
        const url = $in(wm, 'input[type=url]');
        const code = $in(wm, 'input[placeholder="Da codice espansione"]');
        const faction = $in(wm, 'select:not([id])');
        const help = $in(wm, 'h5.collapsible');
        const helpBody = help && help.nextElementSibling;
        const left = $('#watermark-left'), right = $('#watermark-right');
        const colors = [...wm.querySelectorAll('input[type=color]')];
        const removeBtn = $in(wm, 'button[onclick^="uploadWatermark(blank"]');
        const resetBtn = smallBtn($in(wm, 'button[onclick^="resetWatermark"]'), tx('ui.rimetti_al_suo_posto'));
        if (code) { code.placeholder = tx('setfind.placeholder.watermark'); setFinder(code, false, false);
          // I simboli delle filigrane (Keyrune) vogliono il codice minuscolo: lo sistemo prima che Card Conjurer lo legga.
          document.addEventListener('change', e => { if (e.target === code && /^[a-z0-9]{2,6}$/i.test(code.value.trim())) code.value = code.value.trim().toLowerCase(); }, true);
          code.addEventListener('keydown', e => { if (e.key === 'Enter') code.blur(); }); }
        const helpWrap = help ? miniHelp(help, helpBody) : null;
        const colorGrid = make('div', 'st-two');
        const col = (t, el) => { const w = make('div', 'st-col'); w.append(make('span', 'st-field-label', t), ...withEnh(el)); return w; };
        if (left) colorGrid.append(col(tx('ui.colore_a_sinistra'), left));
        if (right) colorGrid.append(col(tx('ui.colore_a_destra'), right));
        const customGrid = make('div', 'st-two');
        if (colors[0]) customGrid.append(col(tx('ui.sinistra'), colors[0]));
        if (colors[1]) customGrid.append(col(tx('ui.destra'), colors[1]));
        const pos = make('div', 'st-sliders');
        pos.append(...[
          slider('X', $('#watermark-x'), () => -W() / 2, () => W()),
          slider('Y', $('#watermark-y'), () => -H() / 2, () => H()),
          slider(tx('ui.scala_2'), $('#watermark-zoom'), 1, 300, 0.1),
        ].filter(Boolean));
        const posHead = make('div', 'st-ihead st-ihead-sm');
        posHead.append(make('h5', 'input-description', tx('ui.posizione_e_dimensione')));
        if (resetBtn) posHead.append(resetBtn);
        const opacity = make('div', 'st-sliders');
        const op = slider(tx('ui.opacita'), $('#watermark-opacity'), 0, 100);
        if (op) opacity.append(op);
        rebuild(wm, [
          head(tx('ui.filigrana'), removeBtn),
          source('watermark', [
            { name: tx('ui.codice'), nodes: [code, helpWrap] },
            { name: tx('ui.fazione'), nodes: [withEnh(faction)] },
            { name: tx('ui.cartella'), nodes: [drop] },
            { name: tx('ui.url'), nodes: [urlField(url, tx('ui.incolla_l_indirizzo_della_filigrana'))] },
          ]),
          colorGrid, opacity,
        ], [
          posHead, pos,
          customGrid.childElementCount ? (() => { const w = make('div', 'st-adv-block'); w.append(make('h5', 'input-description', tx('ui.colori_personalizzati')), customGrid); return w; })() : null,
        ]);
      }

      /* Info in basso > Altre opzioni: righe compatte (nome e spiegazione a sinistra, comando a destra),
         come le altre "Altre opzioni". Gli elementi originali vengono spostati, non ricreati. */
      const info = sec('bottomInfo');
      const infoBody = info && info.querySelector('details.st-more .st-more-body');
      if (infoBody && !infoBody.dataset.stRows) {
        infoBody.dataset.stRows = '1';
        const holder = holderOf(info);
        const btnOf = fn => infoBody.querySelector('button[onclick^="' + fn + '"]');
        const star = smallBtn(btnOf('toggleStarDot'), tx('info.starBtn'));
        const setDef = smallBtn(btnOf('setDefaultCollector'), tx('info.defSave'));
        const clearDef = btnOf('removeDefaultCollector');
        if (clearDef) { clearDef.className = 'st-link-danger'; clearDef.textContent = tx('info.defClear'); }
        const reset = smallBtn(btnOf('resetSerial'), tx('info.serialReset'));
        const num = $('#serial-number'), tot = $('#serial-total');
        const serial = make('div', 'st-serial');
        if (num && tot) { num.placeholder = '001'; tot.placeholder = '500'; num.setAttribute('aria-label', tx('info.serialNum')); tot.setAttribute('aria-label', tx('info.serialTot')); serial.append(num, make('span', 'st-serial-sep', '/'), tot); }
        const pos = make('div', 'st-sliders');
        pos.append(...[
          slider('X', $('#serial-x'), 0, () => W()),
          slider('Y', $('#serial-y'), 0, () => H()),
          slider(tx('info.scale'), $('#serial-scale'), 0.2, 3, 0.05),
        ].filter(Boolean));
        const posHead = make('div', 'st-ihead st-ihead-sm');
        posHead.append(make('h5', 'input-description', tx('info.serialPos')));
        if (reset) posHead.append(reset);
        const posBox = make('div', 'st-serial-pos');
        posBox.append(posHead, pos);
        // Tutto il vecchio contenuto va nel contenitore nascosto; restano solo le righe nuove.
        [...infoBody.children].forEach(c => holder.append(c));
        infoBody.classList.add('st-orows');
        infoBody.append(...[
          orow(tx('info.show'), tx('info.showHint'), switchOf($('#enableCollectorInfo'))),
          orow(tx('info.newStyle'), tx('info.newStyleHint'), switchOf($('#enableNewCollectorStyle'))),
          orow(tx('info.star'), tx('info.starHint'), star),
          orow(tx('info.serial'), tx('info.serialHint'), serial),
          posBox,
          orow(tx('info.def'), tx('info.defHint'), setDef, clearDef),
        ].filter(Boolean));
        // "Importa anche le info in basso" sta nel pannello Importa, ed è acceso di default (una sola volta: poi decide Gian).
        const impInfo = $('#enableImportCollectorInfo');
        if (impInfo) {
          try {
            if (!localStorage.getItem('studio-import-info-default')) {
              localStorage.setItem('studio-import-info-default', '1');
              impInfo.checked = true;
              localStorage.setItem('enableImportCollectorInfo', 'true');
            }
          } catch (e) { /* ignora */ }
          const row = orow(tx('info.importPanel'), tx('info.importPanelHint'), switchOf(impInfo));
          const impBody = importer && importer.panel.querySelector('.st-side-body');
          if (impBody) impBody.append(row); else infoBody.append(row);
          // "Mostra tutte le stampe" è sempre attivo e non compare più: l'elenco "Quale stampa"
          // mostra ogni versione con espansione e numero. La casella resta, nascosta, per Card Conjurer.
          const allPrints = $('#importAllPrints');
          if (allPrints) {
            allPrints.checked = true;
            const oldLab = allPrints.closest('label');
            const grid = oldLab && oldLab.closest('.input-grid');
            if (oldLab) oldLab.style.display = 'none';
            if (grid && ![...grid.querySelectorAll('input, select, button')].some(el => el !== allPrints)) grid.hidden = true;
          }
        }
        // La posizione serve solo quando c'è un numero di serie.
        const paintPos = () => {
          const on = !!(num && num.value.trim());
          posBox.hidden = !on;
          // Prima volta: senza posizione il numero finirebbe in un angolo. Lo metto al suo posto standard.
          const sx = $('#serial-x');
          if (on && sx && sx.value === '' && typeof resetSerial === 'function') resetSerial();
        };
        if (num) num.addEventListener('input', paintPos);
        paintPos();
      }

      // I cursori seguono i numeri anche quando cambiano da soli (trascinamento sulla carta, Adatta, ecc.).
      if (typeof window.drawCard === 'function' && !window.drawCard.studioSliders) {
        const prev = window.drawCard;
        const wrapped = function () { const r = prev.apply(this, arguments); try { syncSliders(); } catch (e) { /* ignora */ } return r; };
        wrapped.studio = prev.studio;
        wrapped.studioSliders = true;
        window.drawCard = wrapped;
      }
      syncSliders();

      /* Sotto-schede: una sola immagine alla volta, come le aree della scheda Testo.
         Il link "Rimuovi" dell'immagine scelta sta sulla riga della domanda, a destra. */
      const parts = ['art', 'setSymbol', 'watermark'].filter(id => sec(id));
      if (parts.length > 1 && !sections.querySelector('.st-imgnav')) {
        const nav = make('div', 'readable-background st-imgnav');
        const ask = make('h5', 'input-description st-imgnav-ask');
        ask.append(make('span', null, tx('img.which')));
        const slot = make('span', 'st-imgnav-slot');
        ask.append(slot);
        const seg = make('div', 'st-subtabs');
        seg.setAttribute('role', 'tablist');
        seg.setAttribute('aria-label', tx('img.which'));
        const removers = {};
        parts.forEach(id => {
          const h = sec(id).querySelector('.st-ibox > .st-ihead');
          if (h) { removers[id] = h.querySelector('.st-link-danger'); h.classList.add('st-gone'); }
        });
        let current = null;
        try { current = localStorage.getItem('studio-img-part'); } catch (e) { /* ignora */ }
        if (!parts.includes(current)) current = parts[0];
        const btns = parts.map(id => {
          const b = make('button', 'st-subtab', tx('img.' + id));
          b.type = 'button';
          b.setAttribute('role', 'tab');
          b.dataset.part = id;
          b.onclick = () => pickPart(id, true);
          b.onkeydown = e => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            const i = (parts.indexOf(id) + (e.key === 'ArrowRight' ? 1 : parts.length - 1)) % parts.length;
            pickPart(parts[i], true); btns[i].focus();
          };
          seg.append(b);
          return b;
        });
        function pickPart(id, user) {
          current = id;
          btns.forEach(b => { const on = b.dataset.part === id; b.classList.toggle('st-on', on); b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; });
          parts.forEach(p => sec(p).classList.toggle('st-img-off', p !== id));
          slot.replaceChildren(...(removers[id] ? [removers[id]] : []));
          if (user) { try { localStorage.setItem('studio-img-part', id); } catch (e) { /* ignora */ } menu.scrollTop = 0; syncSliders(); }
        }
        nav.append(ask, seg);
        sections.insertBefore(nav, sec(parts[0]));
        afterShow = key => {
          const on = key === 'images';
          nav.classList.toggle('hidden', !on);
          parts.forEach(p => sec(p).classList.toggle('st-img-off', on && p !== current));
        };
        pickPart(current, false);
        afterShow(groups.find(g => g.tab && g.tab.classList.contains('selected'))?.key);
      }
    })();

    /* --- Testi sempre leggibili: ogni area resta nei suoi limiti ---
       Il nome non passa sotto il costo di mana, il tipo non passa sotto il simbolo dell'espansione,
       le parole troppo lunghe vanno a capo e le righe in basso si rimpiccioliscono. Lavora su una copia:
       il testo della carta non cambia. */
    if (typeof window.writeText === 'function' && !window.writeText.studio) {
      const origWrite = window.writeText;
      const manaWidth = () => {
        const m = card.text && card.text.mana;
        if (!m || !m.text) return 0;
        const n = (m.text.match(/\{[^}]+\}|[^\s{}]/g) || []).length;
        return n * scaleHeight(m.size || 0.0434) * 1.04 + n * (scaleWidth(m.manaSpacing) || 0);
      };
      const symbolBox = () => {
        if (typeof setSymbol === 'undefined' || !setSymbol.width || setSymbol.width < 2 || !card.setSymbolZoom) return null;
        const x = scaleX(card.setSymbolX), y = scaleY(card.setSymbolY);
        return { x, y, w: setSymbol.width * card.setSymbolZoom, h: setSymbol.height * card.setSymbolZoom };
      };
      const fieldValue = id => { const el = document.getElementById(id); return el ? String(el.value || '') : ''; };
      const fixed = obj => {
        if (!obj || !card || !card.text || typeof obj.text !== 'string') return obj;
        let o = null;
        const copy = () => (o = o || { ...obj });
        const textHeight = obj === card.text.studioPwBelow ? obj.studioTextHeight : null;
        if (textHeight) copy().height = textHeight;
        const x = scaleX(obj.x || 0), w = scaleWidth(obj.width || 1), y = scaleY(obj.y || 0), h = scaleHeight(textHeight || obj.height || 0.05);
        const gap = scaleWidth(0.012);
        // Nome: si ferma prima dei simboli di mana (quando stanno sulla stessa riga).
        if (obj === card.text.title && card.text.mana && !obj.rotation) {
          const m = card.text.mana;
          const my = scaleY(m.y || 0), mh = scaleHeight(m.height || 0.034);
          const right = scaleX(m.x || 0) + scaleWidth(m.width || 1);
          const mw = manaWidth();
          if (mw > 0 && my < y + h && my + mh > y) {
            const limit = right - mw - gap;
            if (limit < x + w && limit - x > w * 0.3) copy().width = (limit - x) / scaleWidth(1);
          }
        }
        // Bifronti: con il cerchio dell'icona a sinistra il nome comincia dopo di lui, anche se il pacchetto
        // scelto ("New") porta il nome più a sinistra prima che la sua cornice sia sulla carta.
        if (obj === card.text.title && !obj.rotation && (obj.x || 0) < 0.16 && window.__studioFaceCircle?.()) {
          const shift = 0.16 - (obj.x || 0);
          const width = (o || obj).width || 0.75;
          copy().x = 0.16;
          o.width = Math.max(0.3, width - shift);
        }
        // Tipo: si ferma prima del simbolo dell'espansione.
        if (obj === card.text.type && !obj.rotation) {
          const b = symbolBox();
          if (b && b.y < y + h * 1.4 && b.y + b.h > y - h * 0.4 && b.x < x + w && b.x - x > w * 0.3) copy().width = (b.x - gap - x) / scaleWidth(1);
        }
        // Testo delle regole attorno alla targhetta di Forza/Costituzione e alla F/C del retro: come sulle carte vere
        // vanno a capo prima solo le righe che arrivano alla loro altezza (zone in studioAvoid, gestite dal motore in
        // js/creator-23.js). Prima l'area intera si fermava sopra di loro e il testo si rimpiccioliva.
        const zones = [];
        if (obj === card.text.rules && card.text.pt && String(card.text.pt.text || '').trim() && !obj.rotation) {
          const p = card.text.pt;
          const plate = (card.frames || []).find(f => /Power\/Toughness/.test(f.name || '') && f.bounds);
          const left = plate ? plate.bounds.x : (p.x || 0);
          const top = plate ? plate.bounds.y : (p.y || 0) - (p.height || 0.0372) * 0.55;
          if (scaleX(left) < x + w && scaleY(top) < y + h) zones.push({ x: left - 0.01, y: top - 0.004, height: 1 });
        }
        // Modali: la barretta dell'altra faccia sta in basso a sinistra; il testo si ferma sopra di lei.
        const flip = card.text.flipsideType;
        if (obj === card.text.rules && flip && !obj.rotation && [flip, card.text.flipSideReminder].some(a => String(a?.text || '').trim())) {
          const limit = scaleY(flip.y || 0) - scaleHeight(0.006);
          const bottom = y + scaleHeight((o || obj).height || 0);
          if (limit < bottom && limit - y > h * 0.5) copy().height = (limit - y) / scaleHeight(1);
        }
        // Bifronti: la F/C del retro è scritta in fondo al riquadro delle regole; il testo si ferma sopra di lei.
        const rem = card.text.reminder;
        // Battaglia: Card Conjurer mette la F/C del retro a metà del riquadro; sulla carta stampata sta in fondo,
        // appena sopra lo scudo della difesa. La sposto lì, così al testo resta quasi tutto il riquadro.
        const remY = () => {
          if (card.version !== 'battle' || !card.text.rules) return rem.y || 0;
          const r = card.text.rules, d = card.text.defense;
          const floor = Math.min(r.y + r.height, d ? d.y : 1);
          return floor - (rem.height || 0.03) - 0.006;
        };
        if (obj === rem && card.version === 'battle' && !obj.rotation) copy().y = remY();
        if (obj === card.text.rules && rem && String(rem.text || '').trim() && !obj.rotation) {
          if (card.version === 'battle') {
            const limit = scaleY(remY()) - scaleHeight(0.004);
            const bottom = y + scaleHeight((o || obj).height || 0);
            // Sulla battaglia sopra la F/C del retro resta poco meno di metà riquadro: basta il 40%.
            if (limit < bottom && limit - y > h * 0.4) copy().height = (limit - y) / scaleHeight(1);
          } else if (rem.align === 'right') {
            // La F/C del retro ("5/5") sta in fondo a destra: zona dal suo bordo sinistro (più un po' d'aria) fino a destra.
            const mctx = fixed.ctx || (fixed.ctx = document.createElement('canvas').getContext('2d'));
            mctx.font = scaleHeight(rem.size || 0.0291) + 'px ' + (rem.font || 'belerenbsc');
            const tw = mctx.measureText(String(rem.text).replace(/\{[^}]*\}/g, '').trim()).width / scaleWidth(1);
            zones.push({ x: (rem.x || 0) + (rem.width || 0) - tw - 0.02, y: rem.y || 0, height: rem.height || 0.0362 });
          }
        }
        if (zones.length) copy().studioAvoid = zones;
        // Piani (Planechase): l'abilità del caos ha il simbolo del caos grande a sinistra e le righe rientrate, come
        // sulla carta stampata ({planechase} di Card Conjurer). Solo nel disegno: il campo di testo resta senza codici.
        // Riconosciuta dal simbolo {CHAOS} o da "chaos ensues" (wording Oracle).
        // Solo il paragrafo che inizia con l'abilità del caos, e mai sui Fenomeni (lì {CHAOS} è un simbolo nel testo).
        const phenomenon = /^\s*(Phenomenon|Fenomeno)\b/i.test(card.text?.type?.text || '');
        if (obj === card.text.rules && /^planechase$/i.test(card.version || '') && !phenomenon && !/\{planechase\}/i.test((o || obj).text || '')) {
          const t = String((o || obj).text || '');
          const chaosLine = /^\s*(whenever chaos ensues|whenever you roll \{chaos\}|ogniqualvolta (?:tiri \{chaos\}|si scatena il caos|il caos))/i;
          const out = t.split('\n').map(p => chaosLine.test(p) ? '{planechase}' + p : p).join('\n');
          if (out !== t) copy().text = out;
        }
        // Righe vuote tra i paragrafi (a capo doppio): sulle carte vere tra un paragrafo e l'altro c'è solo un terzo
        // di riga, quello che Card Conjurer mette già a ogni a capo. Più a capo di fila contano come uno solo.
        if (!obj.oneLine && /\n[ \t]*\n/.test((o || obj).text || '')) copy().text = (o || obj).text.replace(/\n[ \t]*(?:\n[ \t]*)+/g, '\n');
        // Un filo di spazio sotto la barra del tipo: con molto testo la prima riga ci finiva attaccata (richiesta di Gian).
        if (obj === card.text.rules && !obj.rotation) {
          const pad = 0.005;
          const c = copy();
          c.y = (c.y || 0) + pad;
          c.height = Math.max(0.02, (c.height || 0) - pad);
        }
        // Planeswalker: l'abilità che arriva all'altezza dello scudo della fedeltà va a capo prima di raggiungerlo.
        if (card.text.loyalty && (obj === card.text.studioPwBelow || /^ability\d$/.test(Object.keys(card.text).find(k => card.text[k] === obj) || '')) && String(card.text.loyalty.text || '').trim() && !obj.rotation) {
          const L = card.text.loyalty;
          const lx = scaleX(L.x || 0), ly = scaleY(L.y || 0), lh = scaleHeight(L.height || 0.05);
          const shieldTop = ly - lh * 0.35, shieldLeft = lx - scaleWidth(0.012);
          if (y + h > shieldTop && y < ly + lh && shieldLeft < x + w && shieldLeft - x > w * 0.5) copy().width = (shieldLeft - x) / scaleWidth(1);
        }
        // Righe in basso: il valore dei campi entra nel calcolo, così la riga si rimpicciolisce invece di uscire.
        if (card.bottomInfo && Object.values(card.bottomInfo).includes(obj) && /\{elemid/.test(obj.text)) {
          copy().text = obj.text.replace(/\{elemid([\w-]+)\}/g, (all, id) => fieldValue(id).replace(/[{}]/g, ''));
          o.oneLine = true;
        }
        // Parole lunghissime senza spazi: le spezzo perché possano andare a capo.
        // Solo quelle che davvero non entrano nella larghezza del riquadro, con il trattino dove vanno a capo.
        if (!obj.oneLine && /[^\s{}]{12,}/.test((o || obj).text)) {
          const mctx = fixed.ctx || (fixed.ctx = document.createElement('canvas').getContext('2d'));
          const px = scaleHeight(obj.size || 0.038);
          mctx.font = `${px}px ${obj.font || 'mplantini'}`;
          const max = w * 0.92;
          const src = (o || obj).text;
          const out = src.replace(/(^|[\s}])([^\s{}]{12,})/g, (all, pre, word) => {
            if (mctx.measureText(word).width <= max) return all;
            const parts = [];
            let cur = '';
            for (const ch of word) {
              if (cur && mctx.measureText(cur + ch + '-').width > max) { parts.push(cur + '-'); cur = ''; }
              cur += ch;
            }
            parts.push(cur);
            return pre + parts.join(' ');
          });
          if (out !== src) copy().text = out;
        }
        return o || obj;
      };
      const symSig = () => { const b = symbolBox(); return b ? [b.x, b.y, b.w, b.h].map(Math.round).join(',') : ''; };
      let lastSig = null, sigTimer = 0;
      const wrappedWrite = function (obj, ctx) {
        let use = obj;
        try { if (obj === card.text.type) lastSig = symSig(); use = fixed(obj); } catch (e) { use = obj; }
        return origWrite.call(this, use, ctx);
      };
      wrappedWrite.studio = true;
      window.writeText = wrappedWrite;
      // Quando il simbolo dell'espansione cambia (caricato, spostato, ingrandito) riscrivo i testi, così il tipo si adatta.
      if (typeof window.drawCard === 'function' && !window.drawCard.studioTextFit) {
        const prev = window.drawCard;
        const w = function () {
          const r = prev.apply(this, arguments);
          try {
            if (card.text && card.text.type && lastSig !== null && symSig() !== lastSig) {
              lastSig = symSig();
              clearTimeout(sigTimer); sigTimer = setTimeout(() => { if (typeof drawText === 'function') drawText(); }, 120);
            }
          } catch (e) { /* ignora */ }
          return r;
        };
        Object.assign(w, { studio: prev.studio, studioSliders: prev.studioSliders, studioTextFit: true });
        window.drawCard = w;
      }
    }

    /* --- Foglio di stampa: la carta poggia su un foglio con i segni di taglio e una riga di stampa ---
       Il foglio è un elemento a parte dietro il canvas (il canvas non si sposta: i trascinamenti restano intatti).
       La riga di stampa riporta il nome della carta; la barra CMYK del pannello segnala il salvataggio. */
    const saveStatus = make('span', 'st-save-status');
    saveStatus.setAttribute('role', 'status');
    function setSaveState(s) {
      document.body.dataset.stSave = s;
      saveStatus.textContent = s === 'pending' ? tx('sheet.saving') : s === 'saved' ? tx('sheet.saved') : '';
    }
    (() => {
      const grid = $('.creator-grid'), canvas = $('#previewCanvas');
      if (!grid || !canvas || grid.querySelector('.st-sheet')) return;
      const sheet = make('div', 'st-sheet');
      const slug = make('div', 'st-slug');
      slug.setAttribute('aria-hidden', 'true');
      if (window.__studioFaces) { sheet.append(window.__studioFaces.el); window.__studioFaces.paint(); }
      const bars = make('span', 'st-slug-bars');
      ['c', 'm', 'y', 'k'].forEach(k => bars.append(make('i', 'st-ink-' + k)));
      const name = make('span', 'st-slug-name');
      slug.append(bars, name, make('span', 'st-slug-size', tx('sheet.size')));
      sheet.append(slug);
      grid.insertBefore(sheet, canvas);
      // Fusione: sulla carta unita una linea tratteggiata a metà altezza e due tacche nei margini segnano
      // dove si toccano i retri delle due carte (la carta unita è stampata ruotata sulle due affiancate).
      const seam = make('div', 'st-meld-seam');
      seam.setAttribute('aria-hidden', 'true');
      canvas.after(seam);
      const plain = s => String(s || '').replace(/\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim();
      const paintName = () => { const t = card && card.text && card.text.title; name.textContent = plain(t && t.text) || tx('sheet.untitled'); };
      if (typeof window.drawCard === 'function' && !window.drawCard.studioSlug) {
        const prev = window.drawCard;
        const w = function () { const r = prev.apply(this, arguments); try { paintName(); window.__studioFaces?.paint(); } catch (e) { /* ignora */ } return r; };
        Object.assign(w, prev, { studio: prev.studio, studioSliders: prev.studioSliders, studioTextFit: prev.studioTextFit, studioSlug: true });
        window.drawCard = w;
      }
      paintName();
      const tabsEl = $('.creator-menu-tabs');
      if (tabsEl) tabsEl.append(saveStatus);
      const layerList = $('#frame-list');
      if (layerList) layerList.dataset.empty = tx('layers.empty');
    })();

    /* --- Carte orizzontali (Planechase, Battaglie) dritte: Card Conjurer le mostra girate di 90° dentro l'anteprima
       verticale, e passando da una carta verticale restava un pezzo della carta di prima. Con card.landscape
       l'anteprima prende le proporzioni orizzontali (1407 × 1005, senza rotazione) e il foglio si gira (classe
       st-landscape sul body). Il trascinamento dell'illustrazione lo sa (window.__studioLandscapeUpright). --- */
    (() => {
      window.__studioLandscapeUpright = true;
      const canvas = $('#previewCanvas');
      if (!canvas || typeof window.drawCard !== 'function' || window.drawCard.studioUpright) return;
      const PW = 1005, PH = 1407;
      const sizeEl = document.querySelector('.st-slug-size');
      const prev = window.drawCard;
      const w = function () {
        const r = prev.apply(this, arguments);
        try {
          const land = !!(card && card.landscape);
          document.body.classList.toggle('st-landscape', land);
          if (sizeEl) sizeEl.textContent = tx(land ? 'sheet.sizeLand' : 'sheet.size');
          if (land) {
            if (canvas.width !== PH || canvas.height !== PW) { canvas.width = PH; canvas.height = PW; }
            previewContext.setTransform(1, 0, 0, 1, 0, 0);
            previewContext.clearRect(0, 0, canvas.width, canvas.height);
            previewContext.drawImage(cardCanvas, 0, 0, canvas.width, canvas.height);
          } else if (canvas.width !== PW || canvas.height !== PH) {
            canvas.width = PW; canvas.height = PH;
            previewContext.setTransform(1, 0, 0, 1, 0, 0);
            previewContext.drawImage(cardCanvas, 0, 0, canvas.width, canvas.height);
          }
        } catch (e) { /* anteprima non pronta */ }
        return r;
      };
      Object.assign(w, prev, { studioUpright: true });
      window.drawCard = w;
    })();

    /* --- Salvataggio automatico della carta in uso: ricaricando la pagina non si perde niente --- */
    (() => {
      const KEY = 'studio-autosave';
      let timer = 0, ready = false, warned = false;
      const snapshot = () => {
        const c = JSON.parse(JSON.stringify(card));
        (c.frames || []).forEach(f => { delete f.image; (f.masks || []).forEach(m => delete m.image); });
        return JSON.stringify(c);
      };
      // IndexedDB invece di localStorage: le illustrazioni caricate dal computer sono troppo grandi per i 5 MB.
      const idb = () => new Promise((resolve, reject) => {
        const r = indexedDB.open('studio', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('kv');
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      });
      const idbSet = async v => { const db = await idb(); await new Promise((ok, ko) => { const t = db.transaction('kv', 'readwrite'); v === null ? t.objectStore('kv').delete(KEY) : t.objectStore('kv').put(v, KEY); t.oncomplete = ok; t.onerror = () => ko(t.error); }); };
      const idbGet = async () => { const db = await idb(); return new Promise(res => { const q = db.transaction('kv').objectStore('kv').get(KEY); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); }); };
      window.__studioClearAutosave = () => idbSet(null).catch(() => {});
      // Carica una carta da JSON con loadCard (che legge da localStorage): serve per passare da una faccia all'altra.
      window.__studioLoadJSON = async json => {
        const FACE = 'studio-face';
        const proto = Storage.prototype, orig = proto.getItem;
        proto.getItem = function (k) { return k === FACE ? json : orig.call(this, k); };
        try { const p = loadCard(FACE); proto.getItem = orig; await p; } finally { proto.getItem = orig; }
      };
      const save = () => {
        if (!ready || window.__studioNoAutosave || typeof card === 'undefined' || !card || !card.text) return;
        let data;
        try { data = snapshot(); } catch (e) { return; }
        idbSet(data).then(() => setSaveState('saved')).catch(() => {
          setSaveState('error');
          if (!warned && typeof notify === 'function') { warned = true; notify(tx('save.failed'), 8); }
        });
      };
      const later = () => { if (ready) setSaveState('pending'); clearTimeout(timer); timer = setTimeout(save, 800); };
      if (typeof window.drawCard === 'function' && !window.drawCard.studioAutosave) {
        const prev = window.drawCard;
        const w = function () { const r = prev.apply(this, arguments); later(); return r; };
        Object.assign(w, { studio: prev.studio, studioSliders: prev.studioSliders, studioTextFit: prev.studioTextFit, studioAutosave: true });
        window.drawCard = w;
      }
      document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
      window.addEventListener('pagehide', save);
      // Ripristino: aspetto che Card Conjurer abbia finito di preparare la carta iniziale.
      const restore = async () => {
        let saved = null;
        try { saved = await idbGet(); } catch (e) { /* ignora */ }
        if (saved) {
          // loadCard legge da localStorage: per un attimo gli passo il salvataggio da IndexedDB.
          const proto = Storage.prototype, orig = proto.getItem;
          proto.getItem = function (k) { return k === KEY ? saved : orig.call(this, k); };
          try { const p = loadCard(KEY); proto.getItem = orig; await p; window.__studioOrientPreview?.(false); }
          catch (e) { console.warn('Studio: ripristino non riuscito', e); }
          finally { proto.getItem = orig; }
          document.dispatchEvent(new Event('studio-restored'));
        }
        ready = true;
        document.dispatchEvent(new Event('studio-ready'));
      };
      const start = Date.now();
      const wait = () => {
        const settled = typeof card !== 'undefined' && card && card.version && typeof availableFrames !== 'undefined' && availableFrames.length;
        if (settled || Date.now() - start > 6000) setTimeout(restore, 600); else setTimeout(wait, 150);
      };
      wait();
    })();

    /* --- Finestra "Modifica livello": sezioni chiare e cursori con numero accanto --- */
    const sliderRow = (label, num, slider, range) => {
      const row = make('div', 'st-srow');
      const lab = make('label', 'st-srow-label', label);
      if (num.id) lab.htmlFor = num.id;
      if (!slider) {
        slider = make('input');
        slider.type = 'range';
        slider.className = 'st-made';
      }
      slider.classList.add('input');
      const setRange = () => {
        const r = range();
        const v = parseFloat(num.value) || 0;
        slider.min = Math.min(r[0], v); slider.max = Math.max(r[1], v); slider.step = r[2] || 1;
        slider.value = v;
      };
      if (slider.classList.contains('st-made')) {
        slider.addEventListener('input', () => { num.value = slider.value; fire(num, 'input', 'change'); });
      }
      num.addEventListener('input', () => { slider.value = num.value; });
      num.addEventListener('change', () => { slider.value = num.value; });
      row.append(lab, slider, num);
      row.sync = setRange;
      return row;
    };
    const section = (title, ...kids) => { const s = make('section', 'st-esec'); s.append(make('h3', 'st-esec-title', title), ...kids.filter(Boolean)); return s; };
    const buildEditor = (root, prefix, withLook) => {
      if (!root || root.dataset.studioLayout) return;
      root.dataset.studioLayout = '1';
      const W = () => (typeof card !== 'undefined' && card.width) || 2010;
      const H = () => (typeof card !== 'undefined' && card.height) || 2814;
      const id = s => document.getElementById(prefix + s);
      const rows = [];
      const add = (label, numId, sliderId, range) => { const n = id(numId); if (!n) return null; const r = sliderRow(label, n, sliderId ? id(sliderId) : null, range); rows.push(r); return r; };
      const pos = section(tx('ui.posizione_e_dimensioni'),
        add('X', 'x', null, () => [-W(), W()]),
        add('Y', 'y', null, () => [-H(), H()]),
        add(tx('ui.larghezza'), 'width', null, () => [0, 2 * W()]),
        add(tx('ui.altezza'), 'height', null, () => [0, 2 * H()]));
      const oldDivs = [...root.children].filter(c => c.tagName === 'DIV');
      const left = make('div', 'st-ecol');
      const right = make('div', 'st-ecol');
      left.append(pos);
      if (withLook) {
        const opacity = add(tx('ui.opacita'), 'opacity', null, () => [0, 100]);
        const erase = id('erase') && id('erase').closest('label');
        if (erase && erase.firstChild) erase.firstChild.textContent = tx('ui.usa_come_gomma_cancella_quello');
        const alpha = id('alpha') && id('alpha').closest('label');
        if (alpha && alpha.firstChild) alpha.firstChild.textContent = tx('ui.mantieni_la_trasparenza_dei_livelli');
        const overlay = id('color-overlay-check') && id('color-overlay-check').closest('div');
        if (overlay) overlay.classList.add('st-overlay');
        left.append(section(tx('ui.aspetto'), opacity, erase, alpha, overlay));
        right.append(section(tx('ui.colore'),
          add(tx('ui.tonalita'), 'hsl-hue', 'hsl-hue-slider', () => [-180, 180]),
          add(tx('ui.saturazione'), 'hsl-saturation', 'hsl-saturation-slider', () => [-100, 100]),
          add(tx('ui.luminosita'), 'hsl-lightness', 'hsl-lightness-slider', () => [-100, 100])));
        const masks = id('masks');
        const maskBox = masks && masks.closest('div');
        const drop = root.querySelector('.drop-area');
        if (maskBox) {
          const rm = maskBox.querySelector('button.input[onclick*="Mask"]');
          const selBtn = masks.nextElementSibling && masks.nextElementSibling.classList.contains('st-select') ? masks.nextElementSibling : null;
          const line = make('div', 'st-mask-line');
          line.append(masks); if (selBtn) line.append(selBtn); if (rm) { rm.textContent = tx('ui.rimuovi'); line.append(rm); }
          right.append(section(tx('ui.maschere'), line, drop));
        }
      }
      root.querySelectorAll('.st-mini').forEach(m => m.remove());
      const body = make('div', 'st-ebody');
      body.append(left);
      if (right.childElementCount) body.append(right); else body.classList.add('st-ebody-one');
      root.append(body);
      oldDivs.filter(d => !body.contains(d)).forEach(d => d.classList.add('st-gone'));
      const syncAll = () => rows.forEach(r => r.sync());
      new MutationObserver(() => { if (root.classList.contains('opened')) setTimeout(syncAll, 0); }).observe(root, { attributes: true, attributeFilter: ['class'] });
      syncAll();
    };
    buildEditor($('#frame-element-editor'), 'frame-editor-', true);
    buildEditor($('#textbox-editor'), 'textbox-editor-', false);

    /* --- Libreria "Le mie carte" a schermata intera (richiesta di Gian): a sinistra le espansioni, a destra ricerca,
       filtro per colore e griglia di miniature. Clic su una carta = la apre. Menu di ogni carta: Apri, Rinomina,
       Duplica, Sposta in…, Elimina. Dati in window.__studioLibrary (IndexedDB). --- */
    const library = (() => {
      const LIB = window.__studioLibrary;
      if (!LIB) return null;
      const root = make('div', 'st-lib');
      root.hidden = true;
      root.setAttribute('role', 'dialog');
      root.setAttribute('aria-modal', 'true');
      root.tabIndex = -1;
      const side = make('div', 'st-lib-side'), mainEl = make('div', 'st-lib-main');
      root.append(side, mainEl);
      document.body.append(root);
      const state = { view: 'all', color: '', query: '' };
      let cards = [], sets = [], decks = [];
      const COLORS_F = [['', 'lib.colorAll'], ['W', 'lib.colorW'], ['U', 'lib.colorU'], ['B', 'lib.colorB'], ['R', 'lib.colorR'], ['G', 'lib.colorG'], ['M', 'lib.colorM'], ['A', 'lib.colorA'], ['L', 'lib.colorL']];
      // Colore di una carta salvata: dal costo di mana (più colori = multicolore), altrimenti terra o incolore.
      const info = c => {
        if (c._info) return c._info;
        let d = {};
        try { d = JSON.parse(c.data) || {}; } catch (e) { /* carta rovinata */ }
        const t = d.text || {};
        const mana = String((t.mana && t.mana.text) || '').toUpperCase();
        const cols = ['W', 'U', 'B', 'R', 'G'].filter(k => new RegExp('\\{[^}]*' + k + '[^}]*\\}').test(mana));
        const type = String((t.type && t.type.text) || '');
        const color = cols.length > 1 ? 'M' : cols[0] || (/\b(Land|Terra)\b/i.test(type) ? 'L' : 'A');
        const title = String((t.title && t.title.text) || c.key).replace(/\{[^}]*\}/g, '');
        return (c._info = { color, type, title, rarity: String(d.infoRarity || '').toUpperCase() });
      };
      // Chiudendo durante la creazione delle miniature aspetto che la carta di lavoro sia rimessa.
      const close = async () => { if (filling) { stopFill = true; await filling; } root.hidden = true; document.removeEventListener('keydown', onKey, true); };
      // Carta disegnata del tutto: immagini caricate, cornici e testi ridisegnati.
      const settle = async () => {
        await new Promise(r => setTimeout(r, 300));
        const imgs = () => [window.art, window.setSymbol, ...((card && card.frames) || []).flatMap(f => [f.image, ...((f.masks || []).map(m => m.image))])].filter(Boolean);
        const t0 = Date.now();
        while (Date.now() - t0 < 5000 && imgs().some(i => !i.complete)) await new Promise(r => setTimeout(r, 100));
        if (typeof drawFrames === 'function') drawFrames();
        await window.drawText?.();
        await new Promise(r => setTimeout(r, 500));
      };
      const stripped = () => { const c = JSON.parse(JSON.stringify(card)); (c.frames || []).forEach(f => { delete f.image; (f.masks || []).forEach(m => delete m.image); }); return JSON.stringify(c); };
      // Miniature mancanti (carte copiate dal vecchio archivio o salvate senza disegno): ogni carta viene caricata
      // dietro la libreria, fotografata, e alla fine torna la carta di lavoro. Salvataggio automatico spento intanto.
      let filling = null, stopFill = false, fillNote = null;
      const fillThumbs = () => {
        if (filling) return filling;
        const missing = cards.filter(c => !c.thumb);
        if (!missing.length || typeof window.__studioLoadJSON !== 'function') return null;
        stopFill = false;
        filling = (async () => {
          const back = stripped();
          window.__studioNoAutosave = true;
          let done = 0;
          try {
            for (const c of missing) {
              if (stopFill) break;
              if (fillNote) fillNote.textContent = tx('lib.thumbs').replace('{n}', done + 1).replace('{t}', missing.length);
              try {
                await window.__studioLoadJSON(c.data);
                document.dispatchEvent(new Event('studio-restored'));
                await settle();
                const t = LIB.thumb();
                if (t) { const fresh = await LIB.get('cards', c.key); if (fresh) await LIB.put('cards', { ...fresh, thumb: t }); c.thumb = t; }
                else c._thumbError = LIB.thumb.lastError || 'other';
              } catch (e) { c._thumbError = 'load'; console.warn('Studio: carta non disegnata per la miniatura', c.key, e); }
              done++;
              const tileImg = mainEl.querySelector('[data-key="' + CSS.escape(c.key) + '"] .st-lib-card');
              if (tileImg && c.thumb) { const img = make('img'); img.src = c.thumb; img.alt = ''; tileImg.replaceChildren(img); }
              else if (tileImg && c._thumbError) { const ph = tileImg.querySelector('.st-lib-ph'); if (ph) ph.append(make('span', 'st-lib-ph-why', tx('lib.thumbFail.' + c._thumbError))); }
            }
          } finally {
            try { await window.__studioLoadJSON(back); document.dispatchEvent(new Event('studio-restored')); await settle(); } catch (e) { /* ignora */ }
            window.__studioNoAutosave = false;
            if (fillNote) fillNote.textContent = '';
            filling = null;
          }
        })();
        return filling;
      };
      const onKey = e => { if (e.key === 'Escape' && !document.querySelector('.st-backdrop, .st-pop')) { e.preventDefault(); close(); } };
      // Simbolo dell'espansione colorato per rarità dalla sola immagine caricata (come i simboli stampati):
      // comune nero con bordo bianco, non comune argento, rara oro, mitica arancio, con bordo nero.
      const RAR = { C: ['#1a1a1a', '#1a1a1a', '#fff'], U: ['#5f6f79', '#d7e3ea', '#000'], R: ['#7d5d1c', '#e8c97c', '#000'], M: ['#a3240e', '#f7941d', '#000'] };
      const symCache = new Map();
      const colorize = (src, rar) => {
        const key = rar + '|' + src;
        if (symCache.has(key)) return symCache.get(key);
        const p = new Promise(ok => {
          const img = new Image();
          img.onload = () => {
            const H = 240, W = Math.max(1, Math.round(img.naturalWidth * H / (img.naturalHeight || 1))), pad = 14;
            const tint = color => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, W, H); return c; };
            const [a, b, line] = RAR[rar] || RAR.C;
            const out = document.createElement('canvas'); out.width = W + pad * 2; out.height = H + pad * 2;
            const g = out.getContext('2d');
            const edge = tint(line), r = pad * 0.75;
            for (let k = 0; k < 24; k++) { const t = k / 24 * Math.PI * 2; g.drawImage(edge, pad + Math.cos(t) * r, pad + Math.sin(t) * r); }
            const grad = g.createLinearGradient(0, pad, 0, pad + H); grad.addColorStop(0, b); grad.addColorStop(1, a);
            g.drawImage(tint(grad), pad, pad);
            ok(out.toDataURL('image/png'));
          };
          img.onerror = () => ok(null);
          img.src = src;
        });
        symCache.set(key, p);
        return p;
      };
      // Numeri di collezione in ordine Wizards: bianco, blu, nero, rosso, verde, multicolore, incolore, terre;
      // dentro ogni colore in ordine alfabetico. "012/250".
      const ORDER = 'WUBRGMAL';
      const numbers = setId => {
        const list = cards.filter(c => c.setId === setId).sort((x, y) => ORDER.indexOf(info(x).color) - ORDER.indexOf(info(y).color) || info(x).title.localeCompare(info(y).title));
        const total = String(list.length).padStart(3, '0');
        return new Map(list.map((c, i) => [c.key, String(i + 1).padStart(3, '0') + '/' + total]));
      };
      const load = async () => {
        await LIB.migrate().catch(() => {});
        [cards, sets, decks] = await Promise.all([LIB.all('cards'), LIB.all('sets'), LIB.all('decks').catch(() => [])]);
        cards.sort((a, b) => a.key.localeCompare(b.key));
        sets.sort((a, b) => (a.created || 0) - (b.created || 0));
        decks.sort((a, b) => (a.created || 0) - (b.created || 0));
      };
      const visible = () => cards.filter(c => {
        if (state.view === 'none' && c.setId) return false;
        if (state.view !== 'all' && state.view !== 'none' && c.setId !== state.view) return false;
        const i = info(c);
        if (state.color && i.color !== state.color) return false;
        const q = state.query.trim().toLowerCase();
        return !q || c.key.toLowerCase().includes(q) || i.title.toLowerCase().includes(q) || i.type.toLowerCase().includes(q);
      });
      const navItem = (label, count, view, extra) => {
        const b = make('button', 'st-lib-nav' + (state.view === view ? ' st-on' : '')); b.type = 'button';
        if (extra) b.append(extra);
        b.append(make('span', 'st-lib-nav-name', label), make('span', 'st-lib-nav-count', String(count)));
        b.onclick = () => { state.view = view; render(); };
        return b;
      };
      const renderSide = () => {
        const head = make('div', 'st-library-head');
        const title = make('h2', 'st-dialog-title', tx('cards.title'));
        const x = make('button', 'st-icon-btn st-library-close'); x.type = 'button'; x.setAttribute('aria-label', tx('folder.close')); x.onclick = close;
        head.append(title, x);
        const nav = make('div', 'st-lib-navs');
        nav.append(navItem(tx('lib.all'), cards.length, 'all'), navItem(tx('lib.noSet'), cards.filter(c => !c.setId).length, 'none'));
        const setsHead = make('div', 'st-pw-head st-lib-sets-head', tx('lib.sets'));
        const setNav = make('div', 'st-lib-navs');
        sets.forEach(x => {
          const ic = make('span', 'st-lib-sym');
          if (x.symbol) colorize(x.symbol, 'C').then(u => { if (u) { const i = make('img'); i.src = u; i.alt = ''; ic.append(i); } });
          setNav.append(navItem(x.name, cards.filter(c => c.setId === x.id).length, x.id, ic));
        });
        const addSet = make('button', 'st-link st-lib-addset', tx('lib.newSet')); addSet.type = 'button';
        addSet.onclick = () => editSet(null);
        const decksHead = make('div', 'st-pw-head st-lib-sets-head', tx('deck.title'));
        const deckNav = make('div', 'st-lib-navs');
        decks.forEach(d => deckNav.append(navItem(d.name, d.entries.filter(e => e.zone === 'main').reduce((n, e) => n + e.qty, 0), 'deck:' + d.id)));
        const addDeck = make('button', 'st-link st-lib-addset', tx('deck.new')); addDeck.type = 'button';
        addDeck.onclick = () => newDeck(null);
        // Backup: tutte le carte (con la loro espansione) e le espansioni in un file .cardconjurer, lo stesso formato
        // di Card Conjurer ([{key, data}]) più setId e una voce "__studioSets" con le espansioni.
        const backup = make('div', 'st-lib-backup');
        const down = make('button', 'st-link', tx('lib.backupDown')); down.type = 'button';
        down.onclick = () => {
          const items = cards.map(c => { let data = c.data; try { data = JSON.parse(c.data); } catch (e) { /* lasciata com'è */ } return { key: c.key, data, setId: c.setId || null }; });
          items.push({ key: '__studioSets', sets });
          items.push({ key: '__studioDecks', decks });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([JSON.stringify(items)], { type: 'application/json' }));
          a.download = 'studio-carte-' + new Date().toISOString().slice(0, 10) + '.cardconjurer';
          document.body.append(a); a.click(); a.remove();
        };
        const upFile = make('input'); upFile.type = 'file'; upFile.accept = '.cardconjurer,.json,application/json'; upFile.hidden = true; upFile.dataset.studio = '1'; // niente zona di trascinamento: basta il link
        const up = make('button', 'st-link', tx('lib.backupUp')); up.type = 'button'; up.onclick = () => upFile.click();
        upFile.onchange = () => {
          const f = upFile.files && upFile.files[0]; if (!f) return;
          const rd = new FileReader();
          rd.onload = async () => {
            let list = [];
            try { list = JSON.parse(String(rd.result)); } catch (e) { dialog({ title: tx('lib.backupBad'), message: f.name }); return; }
            let n = 0;
            for (const it of Array.isArray(list) ? list : []) {
              if (it && it.key === '__studioSets' && Array.isArray(it.sets)) { for (const x of it.sets) if (x && x.id) await LIB.put('sets', x); continue; }
              if (it && it.key === '__studioDecks' && Array.isArray(it.decks)) { for (const x of it.decks) if (x && x.id && Array.isArray(x.entries)) await LIB.put('decks', x); continue; }
              if (!it || !it.key || !it.data) continue;
              const prev = await LIB.get('cards', it.key).catch(() => null);
              await LIB.put('cards', { key: it.key, data: typeof it.data === 'string' ? it.data : JSON.stringify(it.data), thumb: prev?.thumb || null, setId: it.setId ?? prev?.setId ?? null, updated: Date.now() });
              n++;
            }
            upFile.value = '';
            notify(tx('lib.backupDone').replace('{n}', n), 4);
            refresh();
          };
          rd.readAsText(f);
        };
        backup.append(down, up, upFile);
        side.replaceChildren(head, nav, setsHead, setNav, addSet, decksHead, deckNav, addDeck, backup);
      };
      const tile = (c, num) => {
        const i = info(c);
        const t = make('div', 'st-lib-tile');
        t.dataset.key = c.key;
        const open = make('button', 'st-lib-card'); open.type = 'button';
        open.setAttribute('aria-label', tx('lib.open') + ': ' + c.key);
        if (c.thumb) { const img = make('img'); img.src = c.thumb; img.alt = ''; img.loading = 'lazy'; open.append(img); }
        else { const ph = make('span', 'st-lib-ph'); ph.append(make('span', 'st-lib-ph-name', i.title)); open.append(ph); }
        open.onclick = () => openCard(c);
        const cap = make('div', 'st-lib-cap');
        const name = make('span', 'st-lib-name', c.key);
        if (num) name.prepend(make('span', 'st-lib-num', num.split('/')[0]));
        const more = make('button', 'st-icon-btn st-lib-more'); more.type = 'button';
        more.setAttribute('aria-label', tx('lib.actions') + ': ' + c.key); more.setAttribute('aria-haspopup', 'true');
        more.onclick = () => cardMenu(more, c);
        cap.append(name, more);
        t.append(open, cap);
        return t;
      };
      const renderMain = () => {
        if (String(state.view).startsWith('deck:')) return renderDeck();
        const bar = make('div', 'st-lib-bar');
        const search = make('input', 'st-field st-lib-search'); search.type = 'search';
        search.placeholder = tx('lib.search'); search.value = state.query; search.setAttribute('aria-label', tx('lib.search'));
        search.oninput = () => { state.query = search.value; paintGrid(); };
        const chips = make('div', 'st-lib-colors');
        COLORS_F.forEach(([k, label]) => {
          const b = make('button', 'st-chip' + (state.color === k ? ' st-on' : ''), tx(label)); b.type = 'button';
          b.setAttribute('aria-pressed', String(state.color === k));
          b.onclick = () => { state.color = k; renderMain(); };
          chips.append(b);
        });
        bar.append(search, chips);
        const cur = sets.find(x => x.id === state.view);
        const setHead = cur ? (() => {
          const h = make('div', 'st-lib-sethead');
          const sym = make('span', 'st-lib-sym st-lib-sym-lg');
          if (cur.symbol) colorize(cur.symbol, 'R').then(u => { if (u) { const i = make('img'); i.src = u; i.alt = ''; sym.append(i); } });
          const txt = make('div', 'st-lib-setinfo');
          txt.append(make('h3', 'st-lib-setname', cur.name), make('span', 'st-lib-setmeta', [cur.code, cur.year].filter(Boolean).join(' · ')));
          const edit = make('button', 'st-link', tx('lib.editSet')); edit.type = 'button'; edit.onclick = () => editSet(cur);
          h.append(sym, txt, edit);
          return h;
        })() : null;
        const nums = cur ? numbers(cur.id) : null;
        const count = make('div', 'st-lib-count');
        fillNote = make('span', 'st-lib-thumbnote');
        const grid = make('div', 'st-lib-grid');
        const paintGrid = () => {
          const list = visible();
          count.textContent = tx(list.length === 1 ? 'lib.count1' : 'lib.countN').replace('{n}', list.length);
          if (!list.length) grid.replaceChildren(make('div', 'st-lib-empty', tx(cards.length ? 'lib.emptyFilter' : 'lib.empty')));
          else grid.replaceChildren(...list.map(c => tile(c, nums && nums.get(c.key))));
        };
        paintGrid();
        const countRow = make('div', 'st-lib-countrow'); countRow.append(count, fillNote);
        mainEl.replaceChildren(...[setHead, bar, countRow, grid].filter(Boolean));
        if (document.activeElement === document.body || !root.contains(document.activeElement)) search.focus();
      };
      /* --- Mazzi (richiesta di Gian): nella libreria, sotto le espansioni. Un mazzo contiene carte salvate in Studio
         (src 'lib', per nome di salvataggio) e carte vere di Scryfall (src 'sf'), con quantità e zona: mazzo,
         sideboard, comandante. Lista da incollare e da copiare (formato Arena/MTGO), conteggio per tipo e curva di
         mana. Clic sul nome = la carta si apre nell'editor. --- */
      const ZONES = { main: 'deck.zone.main', side: 'deck.zone.side', cmd: 'deck.zone.cmd' };
      const ZONE_TO = { main: 'deck.toMain', side: 'deck.toSide', cmd: 'deck.toCmd' };
      let addZone = 'main', hoverEntry = null;
      const GROUPS = ['creature', 'planeswalker', 'battle', 'land', 'instant', 'sorcery', 'artifact', 'enchantment', 'other'];
      // Gruppo dal tipo (inglese o italiano, prima faccia): una terra-creatura va tra le creature, una terra-artefatto tra le terre.
      const groupOf = type => {
        const t = String(type || '').split(' // ')[0].toLowerCase();
        const has = (...w) => w.some(x => new RegExp('(^|[^a-zà-ù])' + x + '($|[^a-zà-ù])').test(t));
        if (has('creature', 'creatura')) return 'creature';
        if (has('planeswalker')) return 'planeswalker';
        if (has('battle', 'battaglia')) return 'battle';
        if (has('land', 'terra')) return 'land';
        if (has('instant', 'istantaneo')) return 'instant';
        if (has('sorcery', 'stregoneria')) return 'sorcery';
        if (has('artifact', 'artefatto')) return 'artifact';
        if (has('enchantment', 'incantesimo')) return 'enchantment';
        return 'other';
      };
      // Valore di mana dal costo: numeri per quello che valgono, X/Y/Z zero, ibridi {2/W} due, il resto uno.
      const cmcOf = mana => (String(mana || '').split(' // ')[0].match(/\{[^}]+\}/g) || []).reduce((n, s) => {
        const v = s.slice(1, -1).toUpperCase();
        if (/^\d+$/.test(v)) return n + +v;
        if (/^[XYZ]$/.test(v)) return n;
        const h = v.match(/^(\d+)\//);
        return n + (h ? +h[1] : 1);
      }, 0);
      // Simboli di mana con le immagini di Card Conjurer ({W/U} → wu.svg).
      const manaIcons = mana => {
        const w = make('span', 'st-deck-mana');
        (String(mana || '').split(' // ')[0].match(/\{[^}]+\}/g) || []).forEach(s => {
          const i = make('img'); i.alt = s; i.src = '/img/manaSymbols/' + s.slice(1, -1).toLowerCase().replace(/\//g, '') + '.svg';
          i.onerror = () => i.remove();
          w.append(i);
        });
        return w;
      };
      const libMana = c => { try { const d = JSON.parse(c.data); return String((d.text && d.text.mana && d.text.mana.text) || ''); } catch (e) { return ''; } };
      const fromLib = c => { const i = info(c), m = libMana(c); return { src: 'lib', key: c.key, name: i.title || c.key, type: i.type, mana: m, cmc: cmcOf(m) }; };
      const fromSf = d => {
        const f = (d.card_faces && d.card_faces[0]) || {};
        return { src: 'sf', name: d.name, sfId: d.id, set: d.set, type: d.type_line || f.type_line || '',
          mana: d.mana_cost ? d.mana_cost : (f.mana_cost || ''), cmc: d.cmc || 0,
          image: (d.image_uris && d.image_uris.normal) || (f.image_uris && f.image_uris.normal) || '' };
      };
      // Le carte di Studio prendono nome, tipo e costo aggiornati dalla libreria; se non ci sono più restano col vecchio nome.
      const live = e => {
        if (e.src !== 'lib') return e;
        const c = cards.find(x => x.key === e.key);
        return c ? { ...e, ...fromLib(c), thumb: c.thumb } : { ...e, missing: true };
      };
      const imgOf = e => (e.src === 'lib' ? e.thumb : e.image) || '';
      const same = (a, b) => a.src === b.src && (a.src === 'lib' ? a.key === b.key : a.name.toLowerCase() === b.name.toLowerCase());
      const addTo = (d, entry, zone, qty = 1) => {
        const hit = d.entries.find(e => e.zone === zone && same(e, entry));
        if (hit) hit.qty += qty;
        else d.entries.push({ ...entry, id: 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), zone, qty });
      };
      const saveDeck = d => { d.updated = Date.now(); return LIB.put('decks', d); };
      const sfNamed = async name => {
        const r = await fetch('https://api.scryfall.com/cards/named?exact=' + encodeURIComponent(name), { headers: { Accept: 'application/json' } }).catch(() => null);
        if (!r) throw new Error(tx('deck.offline'));
        return r.ok ? r.json() : null;
      };
      // Molte carte in una volta: /cards/collection, 75 per richiesta.
      const sfCollection = async ids => {
        const found = [], missing = [];
        for (let i = 0; i < ids.length; i += 75) {
          if (i) await new Promise(res => setTimeout(res, 120));
          const r = await fetch('https://api.scryfall.com/cards/collection', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ identifiers: ids.slice(i, i + 75) }) }).catch(() => null);
          if (!r || !r.ok) throw new Error(tx('deck.offline'));
          const j = await r.json();
          found.push(...(j.data || [])); missing.push(...(j.not_found || []));
        }
        return { found, missing };
      };
      // Lista testuale: "4 Lightning Bolt", "4x Name (SET) 123", "SB: 2 Name", intestazioni Deck/Sideboard/Commander;
      // senza intestazioni una riga vuota separa il mazzo dalla sideboard (formato MTGO).
      const parseList = text => {
        const rows = [];
        let zone = 'main', headers = false, seen = false;
        String(text || '').split(/\r?\n/).forEach(raw => {
          let line = raw.trim();
          if (!line) { if (!headers && seen && zone === 'main') zone = 'side'; return; }
          if (/^(\/\/|#)/.test(line)) return;
          const h = line.replace(/:$/, '').toLowerCase();
          if (/^(deck|mazzo|main|mainboard|maindeck)$/.test(h)) { zone = 'main'; headers = true; return; }
          if (/^(sideboard|side)$/.test(h)) { zone = 'side'; headers = true; return; }
          if (/^(commander|comandante)$/.test(h)) { zone = 'cmd'; headers = true; return; }
          if (/^(companion|compagno|maybeboard|considering|about)$/.test(h)) { zone = null; headers = true; return; }
          let z = zone;
          if (/^sb:\s*/i.test(line)) { z = 'side'; line = line.replace(/^sb:\s*/i, ''); }
          if (!z) return;
          const m = line.match(/^(\d+)\s*x?\s+(.+)$/i);
          let qty = 1, rest = line;
          if (m) { qty = +m[1]; rest = m[2]; }
          rest = rest.replace(/\s+\*[A-Z]+\*$/, '');
          let set = null;
          const s = rest.match(/^(.+?)\s+[([]([A-Za-z0-9]{2,6})[)\]](?:\s+\S+)?$/);
          if (s) { rest = s[1]; set = s[2].toLowerCase(); }
          if (qty > 0 && rest.trim()) { rows.push({ qty, name: rest.trim(), set, zone: z }); seen = true; }
        });
        return rows;
      };
      const importRows = async (d, rows) => {
        const mine = new Map();
        cards.forEach(c => { mine.set(c.key.toLowerCase(), c); const t = info(c).title.toLowerCase(); if (t && !mine.has(t)) mine.set(t, c); });
        const found = new Map();
        const index = list => list.forEach(x => [x.name, ...((x.card_faces || []).map(f => f.name))].forEach(n => { const k = String(n).toLowerCase(); if (!found.has(k)) found.set(k, x); }));
        const ids = [], uniq = new Set();
        rows.filter(r => !mine.has(r.name.toLowerCase())).forEach(r => {
          const k = r.name.toLowerCase() + '|' + (r.set || '');
          if (!uniq.has(k)) { uniq.add(k); ids.push(r.set ? { name: r.name, set: r.set } : { name: r.name }); }
        });
        if (ids.length) {
          const first = await sfCollection(ids);
          index(first.found);
          // Espansione sbagliata o sconosciuta: riprovo col solo nome. Nome intero di una bifronte ("A // B"): riprovo con "A".
          const again = first.missing.filter(m => m.name && (m.set || m.name.includes(' // ')) && !found.has(m.name.toLowerCase()))
            .map(m => ({ name: m.name.split(' // ')[0] }));
          if (again.length) index((await sfCollection(again)).found);
        }
        let n = 0;
        const miss = [];
        rows.forEach(r => {
          const c = mine.get(r.name.toLowerCase());
          const x = c ? null : (found.get(r.name.toLowerCase()) || found.get(r.name.split(' // ')[0].toLowerCase()));
          if (!c && !x) { if (!miss.includes(r.name)) miss.push(r.name); return; }
          addTo(d, c ? fromLib(c) : fromSf(x), r.zone, r.qty);
          n += r.qty;
        });
        await saveDeck(d);
        return { n, miss };
      };
      const exportList = d => {
        const block = (z, head) => { const l = d.entries.filter(e => e.zone === z); return l.length ? [head, ...l.map(e => e.qty + ' ' + live(e).name)].join('\n') : ''; };
        return [block('cmd', 'Commander'), block('main', 'Deck'), block('side', 'Sideboard')].filter(Boolean).join('\n\n');
      };
      const pasteList = d => new Promise(resolve => {
        const back = make('div', 'st-backdrop');
        const box = make('div', 'st-dialog st-deck-paste');
        box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
        box.append(make('h2', 'st-dialog-title', tx('deck.pasteTitle')));
        const ta = make('textarea', 'st-field st-deck-textarea'); ta.rows = 14; ta.spellcheck = false;
        ta.setAttribute('aria-label', tx('deck.pasteTitle'));
        ta.placeholder = '4 Lightning Bolt\n20 Mountain\n\nSideboard\n2 Pyroblast';
        const hint = make('p', 'st-orow-hint', tx('deck.pasteHint'));
        const note = make('p', 'st-deck-note'); note.setAttribute('role', 'status');
        const row = make('div', 'st-dialog-actions');
        const done = v => { document.removeEventListener('keydown', onEsc, true); back.remove(); resolve(v); };
        const cancel = make('button', 'st-btn', tx('ui.annulla')); cancel.type = 'button'; cancel.onclick = () => done(null);
        const ok = make('button', 'st-btn st-btn-primary', tx('deck.pasteOk')); ok.type = 'button';
        ok.onclick = async () => {
          const rows = parseList(ta.value);
          if (!rows.length) { ta.focus(); return; }
          ok.disabled = true; note.textContent = tx('deck.pasting');
          try { done(await importRows(d, rows)); } catch (e) { note.textContent = e.message; ok.disabled = false; }
        };
        row.append(cancel, ok);
        box.append(ta, hint, note, row);
        back.append(box);
        document.body.append(back);
        const onEsc = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); } };
        document.addEventListener('keydown', onEsc, true);
        ta.focus();
      });
      const openEntry = async e => {
        if (e.src === 'lib') {
          const c = cards.find(x => x.key === e.key);
          if (c) openCard(c); else dialog({ title: tx('lib.openFailed'), message: e.name });
          return;
        }
        await close();
        // Come "Importa una carta esistente": stessa strada, così Studio sceglie anche la cornice giusta.
        const imp = document.querySelector('#import-name');
        if (imp) { imp.value = e.name; imp.dispatchEvent(new Event('change', { bubbles: true })); }
      };
      const menuOf = (btn, build, width = 200) => {
        if (openPop && openPop.anchor === btn) { closePop(); return; }
        const pop = make('div', 'st-pop st-menu');
        const list = make('div', 'st-menu-list');
        const item = (label, fn, danger) => { const it = make('div', 'st-menu-item' + (danger ? ' st-lib-danger' : ''), label); it.setAttribute('role', 'menuitem'); it.onclick = () => { closePop(); fn(); }; list.append(it); };
        build(item);
        pop.append(list);
        showPop(pop, btn, width);
      };
      const entryMenu = (btn, d, e) => menuOf(btn, item => {
        item(tx('deck.openEditor'), () => openEntry(e));
        Object.keys(ZONES).filter(z => z !== e.zone).forEach(z => item(tx(ZONE_TO[z]), async () => {
          const x = d.entries.find(y => y.id === e.id); if (!x) return;
          const twin = d.entries.find(y => y !== x && y.zone === z && same(y, x));
          if (twin) { twin.qty += x.qty; d.entries = d.entries.filter(y => y !== x); } else x.zone = z;
          await saveDeck(d); await refresh();
        }));
        item(tx('deck.remove'), async () => { d.entries = d.entries.filter(y => y.id !== e.id); await saveDeck(d); await refresh(); }, true);
      });
      const deckMenu = (btn, d) => menuOf(btn, item => {
        item(tx('deck.rename'), async () => {
          const v = await ask(tx('deck.rename'), d.name);
          const nm = v && v.trim();
          if (!nm || nm === d.name) return;
          d.name = nm; await saveDeck(d); await refresh();
        });
        item(tx('deck.delete'), async () => {
          const yes = await dialog({ title: tx('deck.delete'), message: tx('deck.deleteMsg').replace('{name}', d.name), ok: tx('ui.elimina'), cancel: tx('ui.annulla'), danger: true });
          if (yes) { await LIB.del('decks', d.id); state.view = 'all'; await refresh(); }
        }, true);
      });
      const newDeck = async first => {
        const v = await ask(tx('deck.newTitle'), tx('deck.defaultName'));
        const nm = v && v.trim();
        if (!nm) return null;
        const d = { id: 'deck-' + Date.now().toString(36), name: nm, created: Date.now(), updated: Date.now(), entries: [] };
        if (first) addTo(d, fromLib(first), 'main');
        await LIB.put('decks', d);
        state.view = 'deck:' + d.id; hoverEntry = null;
        await refresh();
        return d;
      };
      const addToDeckMenu = (btn, c) => menuOf(btn, item => {
        decks.forEach(d => item(d.name, async () => {
          addTo(d, fromLib(c), 'main'); await saveDeck(d);
          notify(tx('deck.added').replace('{name}', d.name), 3);
          await refresh();
        }));
        item(tx('deck.newFrom'), () => newDeck(c));
      });
      const renderDeck = () => {
        const d = decks.find(x => 'deck:' + x.id === state.view);
        if (!d) { state.view = 'all'; return renderMain(); }
        const entries = d.entries.map(live);
        const sum = z => entries.filter(e => e.zone === z).reduce((n, e) => n + e.qty, 0);
        // Intestazione: nome, conteggi, Incolla lista · Copia lista · menu (Rinomina, Elimina)
        const head = make('div', 'st-deck-head');
        const txt = make('div', 'st-lib-setinfo');
        const meta = [tx('deck.meta').replace('{n}', sum('main'))];
        if (sum('side')) meta.push(tx('deck.metaSide').replace('{n}', sum('side')));
        if (sum('cmd')) meta.push(tx('deck.metaCmd').replace('{n}', sum('cmd')));
        txt.append(make('h3', 'st-lib-setname', d.name), make('span', 'st-deck-meta', meta.join(' · ')));
        const acts = make('div', 'st-deck-acts');
        const link = (label, fn) => { const b = make('button', 'st-link', label); b.type = 'button'; b.onclick = fn; acts.append(b); };
        link(tx('deck.paste'), async () => {
          const res = await pasteList(d);
          if (!res) return;
          hoverEntry = null;
          await refresh();
          notify(tx('deck.pasteDone').replace('{n}', res.n), 3);
          if (res.miss.length) dialog({ title: tx('deck.notFound'), message: tx('deck.notFoundMsg').replace('{list}', res.miss.join(', ')) });
        });
        if (entries.length) link(tx('pr.printDeck'), async () => { printer.addDeck(d); await close(); printer.open(); });
        if (entries.length) link(tx('deck.copy'), async () => {
          const text = exportList(d);
          try { await navigator.clipboard.writeText(text); notify(tx('deck.copied'), 2); }
          catch (e) { dialog({ title: tx('deck.copyFail'), message: text }); }
        });
        const more = make('button', 'st-icon-btn st-lib-more'); more.type = 'button';
        more.setAttribute('aria-label', tx('lib.actions') + ': ' + d.name); more.setAttribute('aria-haspopup', 'true');
        more.onclick = () => deckMenu(more, d);
        acts.append(more);
        head.append(txt, acts);
        // Aggiunta: ricerca (prima le carte di Studio, poi Scryfall) e zona di destinazione.
        const add = make('div', 'st-deck-add');
        const inp = make('input', 'st-field st-deck-find'); inp.type = 'search';
        inp.setAttribute('aria-label', tx('deck.add'));
        // I tasti dicono dove va la prossima carta aggiunta (non filtrano l'elenco): etichetta "Aggiungi in", la ricerca
        // cambia testo e riceve il cursore.
        const zones = make('div', 'st-lib-colors st-deck-zones');
        zones.setAttribute('role', 'group'); zones.setAttribute('aria-label', tx('deck.addIn'));
        zones.append(make('span', 'st-field-label', tx('deck.addIn')));
        const zoneBtns = Object.keys(ZONES).map(z => {
          const b = make('button', 'st-chip', tx(ZONES[z])); b.type = 'button';
          b.onclick = () => { addZone = z; paintZones(); inp.focus(); };
          zones.append(b);
          return [z, b];
        });
        const paintZones = () => {
          zoneBtns.forEach(([z, b]) => { b.classList.toggle('st-on', addZone === z); b.setAttribute('aria-pressed', String(addZone === z)); });
          inp.placeholder = tx('deck.addPh.' + addZone);
        };
        paintZones();
        add.append(inp, zones);
        if (window.__studioFinder) window.__studioFinder(inp, {
          delay: 250, emptyText: tx('cardfind.none'),
          onPick: async r => {
            inp.value = '';
            try {
              let entry = r.lib ? fromLib(r.lib) : null;
              if (!entry) {
                const x = await sfNamed(r.value);
                if (!x) { notify(tx('deck.notFoundOne').replace('{name}', r.value), 4); return; }
                entry = fromSf(x);
              }
              addTo(d, entry, addZone);
              await saveDeck(d);
              await refresh();
              const again = mainEl.querySelector('.st-deck-find'); if (again) again.focus();
            } catch (e) { notify(e.message, 4); }
          },
          query: raw => cardQuery(raw),
        });
        // Conteggio per tipo e curva di mana (solo il mazzo, terre escluse dalla curva).
        const main = entries.filter(e => e.zone === 'main');
        let stats = null;
        if (main.length) {
          stats = make('div', 'st-deck-stats');
          const types = make('div', 'st-deck-types');
          GROUPS.forEach(g => {
            const n = main.filter(e => groupOf(e.type) === g).reduce((s, e) => s + e.qty, 0);
            if (!n) return;
            const it = make('span', 'st-deck-type');
            it.append(make('span', 'st-deck-type-n', String(n)), document.createTextNode(' ' + tx('deck.group.' + g)));
            types.append(it);
          });
          const buckets = Array(8).fill(0);
          main.filter(e => groupOf(e.type) !== 'land').forEach(e => { buckets[Math.min(7, Math.floor(e.cmc || 0))] += e.qty; });
          const max = Math.max(1, ...buckets);
          const curve = make('div', 'st-deck-curve');
          curve.setAttribute('role', 'img');
          curve.setAttribute('aria-label', tx('deck.curve') + ': ' + buckets.map((n, i) => (i === 7 ? '7+' : i) + ' → ' + n).join(', '));
          buckets.forEach((n, i) => {
            const col = make('div', 'st-deck-bar');
            const track = make('span', 'st-deck-bar-track'), fill = make('span', 'st-deck-bar-fill');
            fill.style.height = (n / max * 100) + '%';
            track.append(fill);
            col.append(make('span', 'st-deck-bar-n', n ? String(n) : ''), track, make('span', 'st-deck-bar-x', i === 7 ? '7+' : String(i)));
            curve.append(col);
          });
          const cw = make('div', 'st-deck-curvewrap');
          cw.append(make('span', 'st-field-label', tx('deck.curve')), curve);
          stats.append(types, cw);
        }
        // Elenco per zona e tipo, con l'anteprima della carta sotto il puntatore a destra.
        const body = make('div', 'st-deck-body');
        const list = make('div', 'st-deck-list');
        const pv = make('div', 'st-deck-preview');
        const showPv = e => {
          hoverEntry = e ? e.id : null;
          pv.replaceChildren();
          if (!e) return;
          const src = imgOf(e);
          if (src) { const i = make('img'); i.src = src; i.alt = e.name; pv.append(i); }
          else { const ph = make('span', 'st-lib-ph'); ph.append(make('span', 'st-lib-ph-name', e.name)); pv.append(ph); }
        };
        const row = e => {
          const r = make('div', 'st-deck-row' + (e.missing ? ' st-deck-missing' : ''));
          r.dataset.id = e.id;
          const bump = async k => {
            const x = d.entries.find(y => y.id === e.id); if (!x) return;
            x.qty += k;
            if (x.qty <= 0) d.entries = d.entries.filter(y => y !== x);
            await saveDeck(d); await refresh();
            const b = mainEl.querySelector('[data-id="' + e.id + '"] ' + (k > 0 ? '.st-deck-plus' : '.st-deck-minus'));
            if (b) b.focus();
          };
          const minus = make('button', 'st-icon-btn st-deck-minus'); minus.type = 'button';
          minus.setAttribute('aria-label', tx('deck.less') + ': ' + e.name); minus.onclick = () => bump(-1);
          const plus = make('button', 'st-icon-btn st-deck-plus'); plus.type = 'button';
          plus.setAttribute('aria-label', tx('deck.more') + ': ' + e.name); plus.onclick = () => bump(1);
          const nm = make('button', 'st-deck-name', e.name); nm.type = 'button';
          if (e.missing) nm.title = tx('deck.deleted');
          nm.onclick = () => openEntry(e);
          const mo = make('button', 'st-icon-btn st-lib-more'); mo.type = 'button';
          mo.setAttribute('aria-label', tx('lib.actions') + ': ' + e.name); mo.setAttribute('aria-haspopup', 'true');
          mo.onclick = () => entryMenu(mo, d, e);
          r.append(minus, make('span', 'st-deck-qty', String(e.qty)), plus, nm, manaIcons(e.mana), mo);
          r.addEventListener('mouseenter', () => showPv(e));
          r.addEventListener('focusin', () => showPv(e));
          return r;
        };
        const section = (label, items) => {
          if (!items.length) return;
          const sec = make('section', 'st-deck-sec');
          const hd = make('div', 'st-pw-head st-deck-group');
          hd.append(make('span', null, label), make('span', 'st-deck-group-n', String(items.reduce((s, e) => s + e.qty, 0))));
          sec.append(hd, ...items.sort((a, b) => (a.cmc || 0) - (b.cmc || 0) || a.name.localeCompare(b.name)).map(row));
          list.append(sec);
        };
        section(tx('deck.zone.cmd'), entries.filter(e => e.zone === 'cmd'));
        GROUPS.forEach(g => section(tx('deck.group.' + g), main.filter(e => groupOf(e.type) === g)));
        section(tx('deck.zone.side'), entries.filter(e => e.zone === 'side'));
        if (entries.length) {
          showPv(entries.find(e => e.id === hoverEntry) || entries.find(e => e.zone === 'cmd') || entries[0]);
          body.append(list, pv);
        } else body.append(make('div', 'st-lib-empty', tx('deck.empty')));
        mainEl.replaceChildren(...[head, add, stats, body].filter(Boolean));
        if (document.activeElement === document.body || !root.contains(document.activeElement)) inp.focus();
      };
      /* --- Stampa (richiesta di Gian, come mtg-proxy printer): schermata intera. A sinistra le carte da stampare (carte
         di Studio, carte vere di Scryfall, la carta aperta, mazzi interi) con le copie; a destra foglio, orientamento,
         dimensione, spazio, segni di taglio, sfondo nero, fronte-retro (retri delle bifronti, immagine propria per le
         altre, lato su cui girare il foglio, spostamento del retro) e l'anteprima dei fogli. "Crea PDF" disegna ogni
         carta e scrive il PDF qui sotto (makePdf: immagini JPEG e linee, nessuna libreria). Elenco e opzioni restano
         nello store kv della libreria ("print"). --- */
      const cardQuery = async raw => {
        const q = raw.toLowerCase();
        const own = cards.filter(c => c.key.toLowerCase().includes(q) || info(c).title.toLowerCase().includes(q)).slice(0, 5)
          .map(c => ({ name: info(c).title || c.key, value: c.key, lib: c, meta: make('span', 'st-setfind-meta', tx('deck.mine')) }));
        let names = [];
        try {
          const r = await fetch('https://api.scryfall.com/cards/autocomplete?q=' + encodeURIComponent(raw), { headers: { Accept: 'application/json' } });
          if (r.ok) names = (await r.json()).data || [];
        } catch (e) { if (!own.length) throw new Error(tx('deck.offline')); }
        return [...own, ...names.slice(0, 10).map(n => ({ name: n, value: n }))];
      };
      const printer = (() => {
        const PAPERS = { a4: [210, 297], letter: [215.9, 279.4], a3: [297, 420], legal: [215.9, 355.6] };
        const DEF = { paper: 'a4', landscape: false, scale: 100, gap: 0, marks: true, black: false, duplex: true, flip: 'long', backImg: null, offX: 0, offY: 0 };
        let items = [], opts = { ...DEF }, loaded = false, busy = false;
        const save = () => LIB.put('kv', { k: 'print', v: { items, opts } }).catch(e => console.warn('Studio: stampa non salvata', e));
        const ensure = async () => {
          if (loaded) return;
          const r = await LIB.get('kv', 'print').catch(() => null);
          if (r && r.v) { items = Array.isArray(r.v.items) ? r.v.items : []; opts = { ...DEF, ...(r.v.opts || {}) }; }
          loaded = true;
        };
        const prRoot = make('div', 'st-lib st-printer');
        prRoot.hidden = true;
        prRoot.setAttribute('role', 'dialog'); prRoot.setAttribute('aria-modal', 'true'); prRoot.setAttribute('aria-label', tx('pr.title'));
        prRoot.tabIndex = -1;
        const pSide = make('div', 'st-lib-side st-pr-side'), pMain = make('div', 'st-lib-main st-pr-main');
        prRoot.append(pSide, pMain);
        document.body.append(prRoot);
        const pClose = async () => { if (busy) return; prRoot.hidden = true; document.removeEventListener('keydown', pKey, true); if (filling) await filling.catch(() => {}); };
        const pKey = e => { if (e.key === 'Escape' && !document.querySelector('.st-backdrop, .st-pop')) { e.preventDefault(); pClose(); } };

        // --- Elenco ---
        const uid = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
        const sameItem = (a, b) => a.src === b.src && (a.src === 'lib' ? a.key === b.key : a.src === 'sf' ? a.name.toLowerCase() === b.name.toLowerCase() : false);
        const put = (it, qty = 1) => {
          const hit = items.find(x => sameItem(x, it));
          if (hit) hit.qty += qty; else items.push({ ...it, id: uid(), qty });
        };
        const libCard = it => cards.find(c => c.key === it.key);
        const plain = v => String(v || '').replace(/\{[^}]*\}/g, '').trim();
        const addLib = c => { put({ src: 'lib', key: c.key, name: info(c).title || c.key }); save(); };
        const addSf = d => {
          const f = d.card_faces || [];
          put({ src: 'sf', name: d.name, sfId: d.id, image: (d.image_uris && d.image_uris.normal) || (f[0] && f[0].image_uris && f[0].image_uris.normal) || '', dfc: !d.image_uris && f.length > 1,
            imageBack: (!d.image_uris && f[1] && f[1].image_uris && f[1].image_uris.normal) || '' });
          save();
        };
        const addCurrent = () => {
          put({ src: 'json', data: stripped(), name: plain(card.text && card.text.title && card.text.title.text) || tx('sheet.untitled'), thumb: LIB.thumb() });
          save();
        };
        const addDeck = d => {
          d.entries.filter(e => e.zone !== 'side').forEach(e => {
            if (e.src === 'lib') put({ src: 'lib', key: e.key, name: e.name }, e.qty);
            else put({ src: 'sf', name: e.name, sfId: e.sfId, image: e.image }, e.qty);
          });
          save();
        };
        const thumbOf = it => it.src === 'lib' ? ((libCard(it) || {}).thumb || '') : (it.thumb || it.image || '');
        const backThumb = it => (it.src === 'lib' ? (libCard(it) || {}).thumbBack : it.thumbBack) || '';
        // Miniatura del retro delle carte di Studio bifronti (o da fondere): la carta viene disegnata dietro la
        // schermata della Stampa, come per le miniature della libreria, e il retro resta salvato (thumbBack).
        let filling = null;
        const smallThumb = src => new Promise(ok => {
          const img = new Image();
          img.onload = () => {
            const w = 300, h = Math.round(300 * img.naturalHeight / img.naturalWidth);
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            const g2 = c.getContext('2d'); g2.fillStyle = '#fff'; g2.fillRect(0, 0, w, h); g2.drawImage(img, 0, 0, w, h);
            try { ok(c.toDataURL('image/jpeg', 0.82)); } catch (e) { ok(null); }
          };
          img.onerror = () => ok(null);
          img.src = src;
        });
        const fillBacks = () => {
          if (filling) return filling;
          const need = items.filter(it => it.src !== 'sf' && !it._noBack && hasBack(it) && !backThumb(it));
          if (!need.length || typeof window.__studioCollectFaces !== 'function') return null;
          filling = (async () => {
            const backup = stripped();
            window.__studioNoAutosave = true;
            try {
              for (const it of need) {
                if (prRoot.hidden) break;
                try {
                  const data = it.src === 'lib' ? (libCard(it) || {}).data : it.data;
                  if (!data) continue;
                  await window.__studioLoadJSON(data);
                  document.dispatchEvent(new Event('studio-restored'));
                  await settle();
                  const faces = await window.__studioCollectFaces();
                  const t = faces && faces[0] && faces[0].back ? await smallThumb(faces[0].back) : null;
                  if (!t) { it._noBack = true; continue; }
                  if (it.src === 'lib') {
                    const fresh = await LIB.get('cards', it.key);
                    if (fresh) await LIB.put('cards', { ...fresh, thumbBack: t });
                    const c = libCard(it); if (c) c.thumbBack = t;
                  } else { it.thumbBack = t; save(); }
                  if (!prRoot.hidden) renderMainP();
                } catch (e) { it._noBack = true; console.warn('Studio: retro non disegnato', it.name, e); }
              }
            } finally {
              try { await window.__studioLoadJSON(backup); document.dispatchEvent(new Event('studio-restored')); await settle(); } catch (e) { /* ignora */ }
              window.__studioNoAutosave = false;
              filling = null;
            }
          })();
          return filling;
        };
        const hasBack = it => {
          if (it.src === 'sf') return !!it.dfc;
          const data = it.src === 'lib' ? (libCard(it) || {}).data : it.data;
          try { const d = JSON.parse(data); return !!((d.studioFaces && (d.studioFaces.other || d.studioFaces.pending)) || d.studioMeld); } catch (e) { return false; } // pending: retro importato ma non ancora aperto
        };

        // --- Geometria del foglio (millimetri, origine in alto a sinistra) ---
        const geo = () => {
          let [W, H] = PAPERS[opts.paper] || PAPERS.a4;
          if (opts.landscape) [W, H] = [H, W];
          const k = Math.min(150, Math.max(50, +opts.scale || 100)) / 100, cw = 63 * k, ch = 88 * k, gap = Math.max(0, +opts.gap || 0), m = 6;
          const cols = Math.max(0, Math.floor((W - 2 * m + gap) / (cw + gap))), rows = Math.max(0, Math.floor((H - 2 * m + gap) / (ch + gap)));
          const gw = cols * cw + Math.max(0, cols - 1) * gap, gh = rows * ch + Math.max(0, rows - 1) * gap;
          return { W, H, cw, ch, gap, cols, rows, per: cols * rows, x0: (W - gw) / 2, y0: (H - gh) / 2, gw, gh };
        };
        // Posto della carta i; sul retro a specchio: girando sul lato lungo di un foglio verticale si invertono le colonne.
        const slot = (g, i, back) => {
          let c = i % g.cols, r = Math.floor(i / g.cols);
          if (back) { if ((opts.flip === 'long') !== opts.landscape) c = g.cols - 1 - c; else r = g.rows - 1 - r; }
          return { x: g.x0 + c * (g.cw + g.gap) + (back ? +opts.offX || 0 : 0), y: g.y0 + r * (g.ch + g.gap) + (back ? +opts.offY || 0 : 0) };
        };
        const cutLines = g => {
          const xs = new Set(), ys = new Set();
          for (let c = 0; c < g.cols; c++) { const x = g.x0 + c * (g.cw + g.gap); xs.add(+x.toFixed(3)); xs.add(+(x + g.cw).toFixed(3)); }
          for (let r = 0; r < g.rows; r++) { const y = g.y0 + r * (g.ch + g.gap); ys.add(+y.toFixed(3)); ys.add(+(y + g.ch).toFixed(3)); }
          const L = 4, d = 1, out = [];
          xs.forEach(x => { out.push([x, g.y0 - d - L, x, g.y0 - d], [x, g.y0 + g.gh + d, x, g.y0 + g.gh + d + L]); });
          ys.forEach(y => { out.push([g.x0 - d - L, y, g.x0 - d, y], [g.x0 + g.gw + d, y, g.x0 + g.gw + d + L, y]); });
          return out;
        };
        const bleed = g => (g.gap > 0 ? Math.min(g.gap / 2, 1.5) : 1);

        // --- PDF: oggetti scritti a mano (catalogo, pagine, immagini JPEG con DCTDecode, contenuti) ---
        const makePdf = (W, H, pages, images) => {
          const enc = new TextEncoder(), pt = 72 / 25.4, parts = [], offsets = [];
          let len = 0;
          const push = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
          push(new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 226, 227, 207, 211, 10])); // %PDF-1.4 + riga binaria
          const ids = { catalog: 1, pages: 2 };
          let next = 3;
          images.forEach(im => { im.obj = next++; });
          const pageObjs = pages.map(() => { const o = { page: next++, content: next++ }; return o; });
          const obj = (id, write) => { offsets[id] = len; push(id + ' 0 obj\n'); write(); push('\nendobj\n'); };
          obj(ids.catalog, () => push('<< /Type /Catalog /Pages 2 0 R >>'));
          obj(ids.pages, () => push('<< /Type /Pages /Kids [' + pageObjs.map(o => o.page + ' 0 R').join(' ') + '] /Count ' + pages.length + ' >>'));
          images.forEach(im => obj(im.obj, () => {
            push('<< /Type /XObject /Subtype /Image /Width ' + im.w + ' /Height ' + im.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.bytes.length + ' >>\nstream\n');
            push(im.bytes); push('\nendstream');
          }));
          const byId = new Map(images.map(im => [im.id, im]));
          pages.forEach((p, i) => {
            const o = pageObjs[i];
            const xo = [...p.used].map(id => '/Im' + id + ' ' + byId.get(id).obj + ' 0 R').join(' ');
            obj(o.page, () => push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + (W * pt).toFixed(2) + ' ' + (H * pt).toFixed(2) + '] /Resources << /XObject << ' + xo + ' >> >> /Contents ' + o.content + ' 0 R >>'));
            const body = enc.encode(p.ops);
            obj(o.content, () => { push('<< /Length ' + body.length + ' >>\nstream\n'); push(body); push('\nendstream'); });
          });
          const xref = len, count = next;
          let x = 'xref\n0 ' + count + '\n0000000000 65535 f \n';
          for (let id = 1; id < count; id++) x += String(offsets[id]).padStart(10, '0') + ' 00000 n \n';
          push(x + 'trailer\n<< /Size ' + count + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
          return new Blob(parts, { type: 'application/pdf' });
        };
        const pageOps = (g, chunk, back) => {
          const pt = 72 / 25.4, n = v => (v * pt).toFixed(2), Y = (y, h) => n(g.H - y - h);
          let s = '';
          const used = new Set(), e = bleed(g);
          if (opts.black) chunk.forEach((c, i) => {
            if (!c || (back && !c.back)) return;
            const { x, y } = slot(g, i, back);
            s += '0 g ' + n(x - e) + ' ' + Y(y - e, g.ch + 2 * e) + ' ' + n(g.cw + 2 * e) + ' ' + n(g.ch + 2 * e) + ' re f\n';
          });
          chunk.forEach((c, i) => {
            if (!c) return;
            const im = back ? c.back : c.front;
            if (!im) return;
            const { x, y } = slot(g, i, back);
            used.add(im.id);
            s += 'q ' + n(g.cw) + ' 0 0 ' + n(g.ch) + ' ' + n(x) + ' ' + Y(y, g.ch) + ' cm /Im' + im.id + ' Do Q\n';
          });
          if (opts.marks && !back) {
            s += '0.35 G 0.4 w\n';
            cutLines(g).forEach(([x1, y1, x2, y2]) => { s += n(x1) + ' ' + n(g.H - y1) + ' m ' + n(x2) + ' ' + n(g.H - y2) + ' l S\n'; });
          }
          return { ops: s, used };
        };
        // Immagine → JPEG verticale (le carte orizzontali vengono girate), larga al massimo 900 px (~360 dpi a 63 mm).
        const toJpeg = (src, bg) => new Promise((ok, ko) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const land = img.naturalWidth > img.naturalHeight;
            const sw = land ? img.naturalHeight : img.naturalWidth, sh = land ? img.naturalWidth : img.naturalHeight;
            const w = Math.min(900, sw), h = Math.round(w * sh / sw);
            const c = document.createElement('canvas'); c.width = w; c.height = h;
            const g2 = c.getContext('2d');
            g2.fillStyle = bg; g2.fillRect(0, 0, w, h);
            if (land) { g2.translate(w, 0); g2.rotate(Math.PI / 2); g2.drawImage(img, 0, 0, h, w); } else g2.drawImage(img, 0, 0, w, h);
            try { c.toBlob(b => (b ? b.arrayBuffer().then(a => ok({ bytes: new Uint8Array(a), w, h })) : ko(new Error('blob'))), 'image/jpeg', 0.92); } catch (e) { ko(e); }
          };
          img.onerror = () => ko(new Error('img'));
          img.src = src;
        });
        const sfCard = async it => {
          const url = it.sfId ? 'https://api.scryfall.com/cards/' + it.sfId : 'https://api.scryfall.com/cards/named?exact=' + encodeURIComponent(it.name);
          const r = await fetch(url, { headers: { Accept: 'application/json' } }).catch(() => null);
          if (!r || !r.ok) throw new Error('sf');
          return r.json();
        };
        const sfFaces = d => {
          const png = x => x && x.image_uris && (x.image_uris.png || x.image_uris.large);
          const f = d.card_faces || [];
          if (!d.image_uris && f.length > 1 && png(f[0])) return [{ front: png(f[0]), back: png(f[1]) }];
          return [{ front: png(d), back: null }];
        };
        const build = async progress => {
          const g = geo();
          if (!g.per) throw new Error(tx('pr.tooBig'));
          const bg = opts.black ? '#000' : '#fff';
          const images = new Map();
          let nextId = 0;
          const addImg = async src => {
            if (!src) return null;
            if (images.has(src)) return images.get(src);
            const v = { id: ++nextId, ...(await toJpeg(src, bg)) };
            images.set(src, v);
            return v;
          };
          const out = [], fails = [];
          const studio = items.some(it => it.src !== 'sf');
          const backup = studio ? stripped() : null;
          if (studio) window.__studioNoAutosave = true;
          try {
            let done = 0;
            for (const it of items) {
              progress(tx('pr.preparing').replace('{n}', ++done).replace('{t}', items.length));
              try {
                let faces;
                if (it.src === 'sf') {
                  faces = sfFaces(await sfCard(it));
                  await new Promise(r => setTimeout(r, 80));
                } else {
                  const data = it.src === 'lib' ? (libCard(it) || {}).data : it.data;
                  if (!data) throw new Error('missing');
                  await window.__studioLoadJSON(data);
                  document.dispatchEvent(new Event('studio-restored'));
                  await settle();
                  faces = await window.__studioCollectFaces();
                }
                const one = [];
                for (const f of faces) one.push({ front: await addImg(f.front), back: await addImg(f.back) });
                if (!one.length || !one[0].front) throw new Error('empty');
                for (let q = 0; q < it.qty; q++) out.push(...one);
              } catch (e) { console.warn('Studio: carta non stampata', it.name, e); fails.push(it.name); }
            }
          } finally {
            if (studio) {
              try { await window.__studioLoadJSON(backup); document.dispatchEvent(new Event('studio-restored')); await settle(); } catch (e) { /* ignora */ }
              window.__studioNoAutosave = false;
            }
          }
          progress(tx('pr.writing'));
          const custom = opts.duplex && opts.backImg ? await addImg(opts.backImg).catch(() => null) : null;
          const seq = opts.duplex ? out.map(c => ({ front: c.front, back: c.back || custom }))
            : beside(out, g.cols);
          const withBacks = seq.some(c => c && c.back);
          const pages = [];
          for (let p = 0; p < seq.length; p += g.per) {
            const chunk = seq.slice(p, p + g.per);
            pages.push(pageOps(g, chunk, false));
            if (withBacks) pages.push(pageOps(g, chunk, true));
          }
          return { blob: pages.length ? makePdf(g.W, g.H, pages, [...images.values()]) : null, fails };
        };

        // --- Schermata ---
        const chips = (label, list, cur, set) => {
          const w = make('div', 'st-pr-opt');
          w.append(make('span', 'st-field-label', label));
          const row = make('div', 'st-lib-colors');
          row.setAttribute('role', 'group'); row.setAttribute('aria-label', label);
          list.forEach(([v, text]) => {
            const b = make('button', 'st-chip' + (cur === v ? ' st-on' : ''), text); b.type = 'button';
            b.setAttribute('aria-pressed', String(cur === v));
            b.onclick = () => { set(v); save(); renderP(); };
            row.append(b);
          });
          w.append(row);
          return w;
        };
        const toggle = (text, key) => {
          const b = make('button', 'st-chip' + (opts[key] ? ' st-on' : ''), text); b.type = 'button';
          b.setAttribute('aria-pressed', String(!!opts[key]));
          b.onclick = () => { opts[key] = !opts[key]; save(); renderP(); };
          return b;
        };
        const num = (label, key, attrs) => {
          const w = make('label', 'st-pr-num');
          const f = make('input', 'st-field'); f.type = 'number'; f.value = opts[key];
          Object.assign(f, attrs);
          f.onchange = () => { const v = parseFloat(String(f.value).replace(',', '.')); opts[key] = isFinite(v) ? v : DEF[key]; save(); renderP(); };
          w.append(make('span', 'st-pr-num-label', label), f);
          return w;
        };
        // Senza fronte-retro il retro di una bifronte va subito a destra del suo fronte, nella stessa riga: se il fronte
        // cadrebbe nell'ultima colonna lascio un posto vuoto (null) e la coppia comincia la riga dopo.
        const beside = (list, cols) => {
          const out = [];
          list.forEach(c => {
            if (!c.back) { out.push({ front: c.front, name: c.name }); return; }
            if (cols > 1 && out.length % cols === cols - 1) out.push(null);
            out.push({ front: c.front, name: c.name }, { front: c.back, isBack: true });
          });
          return out;
        };
        // Millimetri con un decimale nel formato della lingua (63,0 in italiano, 63.0 in inglese).
        const mm1 = v => { try { return new Intl.NumberFormat(document.documentElement.lang || 'it', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(v); } catch (e) { return v.toFixed(1); } };
        const previewSeq = () => {
          const out = [];
          items.forEach(it => {
            const t = thumbOf(it), b = hasBack(it);
            for (let q = 0; q < it.qty; q++) {
              if (opts.duplex) out.push({ front: t, name: it.name, back: b ? { src: it.imageBack || backThumb(it) || '', name: tx('pr.backOf').replace('{name}', it.name) } : (opts.backImg ? { src: opts.backImg } : null) });
              else out.push({ front: t, name: it.name, back: b ? { src: it.imageBack || backThumb(it) || '', name: tx('pr.backOf').replace('{name}', it.name) } : null });
            }
          });
          if (opts.duplex) return out;
          // Senza fronte-retro: il retro accanto al suo fronte (anteprima: il retro non è ancora disegnato, c'è il nome).
          return beside(out, geo().cols).map(c => c && (c.isBack ? { front: c.front && c.front.src || '', name: c.front && c.front.name } : c));
        };
        const sheetView = (g, chunk, back, label) => {
          const k = (opts.duplex ? 200 : 230) / g.W;
          const wrap = make('figure', 'st-pr-sheetwrap');
          const page = make('div', 'st-pr-sheet');
          page.style.width = (g.W * k) + 'px'; page.style.height = (g.H * k) + 'px';
          const e = bleed(g);
          chunk.forEach((c, i) => {
            if (!c) return;
            const face = back ? c.back : { src: c.front, name: c.name };
            if (!face) return;
            const { x, y } = slot(g, i, back);
            if (opts.black) { const bl = make('span', 'st-pr-black'); Object.assign(bl.style, { left: (x - e) * k + 'px', top: (y - e) * k + 'px', width: (g.cw + 2 * e) * k + 'px', height: (g.ch + 2 * e) * k + 'px' }); page.append(bl); }
            const cell = make('span', 'st-pr-cell');
            Object.assign(cell.style, { left: x * k + 'px', top: y * k + 'px', width: g.cw * k + 'px', height: g.ch * k + 'px' });
            if (face.src) {
              const im = make('img'); im.alt = ''; im.loading = 'lazy'; im.src = face.src;
              im.onload = () => { if (im.naturalWidth > im.naturalHeight) { im.classList.add('st-pr-rot'); im.style.width = cell.style.height; im.style.height = cell.style.width; } };
              cell.append(im);
            } else cell.append(make('span', 'st-pr-ph', face.name || ''));
            page.append(cell);
          });
          if (opts.marks && !back) {
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'st-pr-marks'); svg.setAttribute('viewBox', '0 0 ' + g.W + ' ' + g.H);
            cutLines(g).forEach(([x1, y1, x2, y2]) => { const l = document.createElementNS(svg.namespaceURI, 'line'); l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2); l.setAttribute('y2', y2); svg.append(l); });
            page.append(svg);
          }
          wrap.append(make('figcaption', 'st-pr-cap', label), page);
          return wrap;
        };
        let status = null, makeBtn = null, btns = [];
        // Stampa: il PDF in una cornice nascosta e la finestra di stampa del browser; se non si può, lo scarica.
        const printBlob = (blob, fallback) => {
          const url = URL.createObjectURL(blob);
          const f = make('iframe', 'st-pr-printframe');
          f.title = tx('pr.title');
          f.onload = () => setTimeout(() => {
            try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { fallback(); }
          }, 400);
          f.src = url;
          document.body.append(f);
          setTimeout(() => { f.remove(); URL.revokeObjectURL(url); }, 10 * 60 * 1000);
        };
        const renderSideP = () => {
          const head = make('div', 'st-library-head');
          const x = make('button', 'st-icon-btn st-library-close'); x.type = 'button'; x.setAttribute('aria-label', tx('folder.close')); x.onclick = pClose;
          head.append(make('h2', 'st-dialog-title', tx('pr.title')), x);
          const inp = make('input', 'st-field st-pr-find'); inp.type = 'search';
          inp.placeholder = tx('pr.addPh'); inp.setAttribute('aria-label', tx('pr.addPh'));
          if (window.__studioFinder) window.__studioFinder(inp, {
            delay: 250, emptyText: tx('cardfind.none'), query: cardQuery,
            onPick: async r => {
              inp.value = '';
              try {
                if (r.lib) addLib(r.lib);
                else { const d = await sfNamed(r.value); if (!d) { notify(tx('deck.notFoundOne').replace('{name}', r.value), 4); return; } addSf(d); }
                renderP();
                const again = pSide.querySelector('.st-pr-find'); if (again) again.focus();
              } catch (e) { notify(e.message, 4); }
            },
          });
          const acts = make('div', 'st-pr-acts');
          const link = (label, fn) => { const b = make('button', 'st-link', label); b.type = 'button'; b.onclick = fn; acts.append(b); return b; };
          link(tx('pr.addCurrent'), () => { addCurrent(); renderP(); });
          if (decks.length) {
            const dl = link(tx('pr.addDeck'), () => menuOf(dl, item => decks.forEach(d => item(d.name, () => { addDeck(d); renderP(); }))));
            dl.setAttribute('aria-haspopup', 'true');
          }
          if (items.length) link(tx('pr.clear'), () => { items = []; save(); renderP(); });
          const listHead = make('div', 'st-pw-head st-deck-group');
          const total = items.reduce((n, it) => n + it.qty, 0);
          listHead.append(make('span', null, tx('pr.list')), make('span', 'st-deck-group-n', String(total)));
          const list = make('div', 'st-pr-list');
          if (!items.length) list.append(make('p', 'st-pr-empty', tx('pr.empty')));
          items.forEach(it => {
            const r = make('div', 'st-deck-row st-pr-row');
            const bump = k => {
              it.qty += k;
              if (it.qty <= 0) items = items.filter(y => y !== it);
              save(); renderP();
              const b = pSide.querySelector('[data-id="' + it.id + '"] ' + (k > 0 ? '.st-deck-plus' : '.st-deck-minus')); if (b) b.focus();
            };
            r.dataset.id = it.id;
            const minus = make('button', 'st-icon-btn st-deck-minus'); minus.type = 'button'; minus.setAttribute('aria-label', tx('deck.less') + ': ' + it.name); minus.onclick = () => bump(-1);
            const plus = make('button', 'st-icon-btn st-deck-plus'); plus.type = 'button'; plus.setAttribute('aria-label', tx('deck.more') + ': ' + it.name); plus.onclick = () => bump(1);
            const rm = make('button', 'st-icon-btn st-pr-rm'); rm.type = 'button'; rm.setAttribute('aria-label', tx('pr.remove') + ': ' + it.name);
            rm.onclick = () => { items = items.filter(y => y !== it); save(); renderP(); };
            const missing = it.src === 'lib' && !libCard(it);
            const nm = make('span', 'st-pr-name' + (missing ? ' st-deck-missing' : ''), it.name);
            if (missing) nm.title = tx('deck.deleted');
            r.append(minus, make('span', 'st-deck-qty', String(it.qty)), plus, nm, rm);
            list.append(r);
          });
          pSide.replaceChildren(head, inp, acts, listHead, list);
        };
        const renderMainP = () => {
          const g = geo();
          const seq = previewSeq();
          const sheets = g.per ? Math.ceil(seq.length / g.per) : 0;
          const head = make('div', 'st-deck-head');
          const txt = make('div', 'st-lib-setinfo');
          const n = items.reduce((s, it) => s + it.qty, 0);
          txt.append(make('h3', 'st-lib-setname', tx('pr.title')),
            make('span', 'st-deck-meta', (n === 1 ? tx('pr.summary1') : tx('pr.summary').replace('{n}', n)).replace('{s}', sheets) + (g.per ? ' · ' + tx('pr.perSheet').replace('{n}', g.per) : '')));
          const right = make('div', 'st-pr-go');
          status = make('span', 'st-pr-status'); status.setAttribute('role', 'status');
          // Due azioni con lo stesso PDF: Stampa (apre la finestra di stampa) e Scarica PDF (lo salva).
          const saveBtn = make('button', 'st-btn', tx('pr.download')); saveBtn.type = 'button';
          makeBtn = make('button', 'st-btn st-btn-primary', tx('pr.print')); makeBtn.type = 'button';
          [saveBtn, makeBtn].forEach(b => { b.disabled = !n || !g.per || busy; });
          makeBtn.onclick = () => makePdfNow('print');
          saveBtn.onclick = () => makePdfNow('save');
          btns = [saveBtn, makeBtn];
          right.append(status, saveBtn, makeBtn);
          head.append(txt, right);
          const withBacks = opts.duplex && seq.some(c => c && c.back);
          const how = make('p', 'st-pr-howto', tx('pr.howTo') + (withBacks ? ' ' + tx('pr.howToDuplex').replace('{side}', tx('pr.flip.' + opts.flip).toLowerCase()) : ''));
          // Opzioni
          const o = make('div', 'st-pr-opts');
          o.append(
            chips(tx('pr.paper'), Object.keys(PAPERS).map(p => [p, tx('pr.paper.' + p)]), opts.paper, v => { opts.paper = v; }),
            chips(tx('pr.orient'), [[false, tx('pr.portrait')], [true, tx('pr.landscape')]], opts.landscape, v => { opts.landscape = v; }),
          );
          const size = make('div', 'st-pr-opt');
          size.append(make('span', 'st-field-label', tx('pr.size')));
          const sizeRow = make('div', 'st-pr-inline');
          sizeRow.append(num('%', 'scale', { min: 50, max: 150, step: 1 }), make('span', 'st-orow-hint', tx('pr.sizeHint').replace('{w}', mm1(g.cw)).replace('{h}', mm1(g.ch))));
          size.append(sizeRow);
          o.append(size, chips(tx('pr.gap'), [0, 1, 2, 3].map(v => [v, tx('pr.gapMm').replace('{n}', v)]), +opts.gap, v => { opts.gap = v; }));
          const extras = make('div', 'st-pr-opt');
          extras.append(make('span', 'st-field-label', tx('pr.extras')));
          const ex = make('div', 'st-lib-colors');
          ex.append(toggle(tx('pr.marks'), 'marks'), toggle(tx('pr.black'), 'black'), toggle(tx('pr.duplex'), 'duplex'));
          extras.append(ex);
          o.append(extras);
          if (opts.duplex) {
            const backs = make('div', 'st-pr-opt st-pr-backs');
            backs.append(make('span', 'st-field-label', tx('pr.backImg')));
            const br = make('div', 'st-pr-inline');
            if (opts.backImg) { const im = make('img', 'st-pr-backthumb'); im.src = opts.backImg; im.alt = ''; br.append(im); }
            const file = make('input'); file.type = 'file'; file.accept = 'image/png,image/jpeg,image/webp'; file.hidden = true; file.dataset.studio = '1';
            file.onchange = () => {
              const fl = file.files && file.files[0]; if (!fl) return;
              const rd = new FileReader();
              rd.onload = () => { opts.backImg = String(rd.result); save(); renderP(); };
              rd.readAsDataURL(fl);
            };
            const pick = make('button', 'st-link', tx('pr.backPick')); pick.type = 'button'; pick.onclick = () => file.click();
            br.append(pick, file);
            if (opts.backImg) { const rmB = make('button', 'st-link', tx('pr.backRemove')); rmB.type = 'button'; rmB.onclick = () => { opts.backImg = null; save(); renderP(); }; br.append(rmB); }
            backs.append(br, make('span', 'st-orow-hint', tx(opts.backImg ? 'pr.backImgHint' : 'pr.backNone')));
            const off = make('div', 'st-pr-opt');
            off.append(make('span', 'st-field-label', tx('pr.offset')));
            const or = make('div', 'st-pr-inline');
            or.append(num('X', 'offX', { step: 0.1, min: -10, max: 10 }), num('Y', 'offY', { step: 0.1, min: -10, max: 10 }));
            off.append(or, make('span', 'st-orow-hint', tx('pr.offsetHint')));
            o.append(backs, chips(tx('pr.flip'), [['long', tx('pr.flip.long')], ['short', tx('pr.flip.short')]], opts.flip, v => { opts.flip = v; }), off);
          }
          // Anteprima
          // Tutti i fogli; con i retri ogni foglio è una coppia: fronte e, accanto, il suo retro.
          const pv = make('div', 'st-pr-pages' + (withBacks ? ' st-pr-paired' : ''));
          if (!g.per) pv.append(make('p', 'st-pr-empty', tx('pr.tooBig')));
          else for (let p = 0; p < sheets; p++) {
            const chunk = seq.slice(p * g.per, (p + 1) * g.per);
            const front = sheetView(g, chunk, false, tx('pr.front').replace('{n}', p + 1));
            if (!withBacks) { pv.append(front); continue; }
            const pair = make('div', 'st-pr-pair');
            pair.append(front, sheetView(g, chunk, true, tx('pr.back').replace('{n}', p + 1)));
            pv.append(pair);
          }
          pMain.replaceChildren(head, how, o, pv);
        };
        const renderP = () => { renderSideP(); renderMainP(); fillBacks(); };
        const makePdfNow = async mode => {
          if (busy) return;
          busy = true; btns.forEach(b => { b.disabled = true; });
          if (filling) await filling.catch(() => {});
          const say = t => { if (status) status.textContent = t; };
          try {
            const { blob, fails } = await build(say);
            if (blob) {
              const name = 'studio-stampa-' + new Date().toISOString().slice(0, 10) + '.pdf';
              const download = () => {
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob); a.download = name;
                document.body.append(a); a.click(); a.remove();
                setTimeout(() => URL.revokeObjectURL(a.href), 60000);
                say(tx('pr.done').replace('{name}', name));
              };
              // Nell'app Card Studio il PDF si apre nel visore di sistema, da cui si stampa; nel browser la finestra di stampa.
              if (mode === 'print' && window.cardStudio && window.cardStudio.openPdf) {
                const opened = await window.cardStudio.openPdf(new Uint8Array(await blob.arrayBuffer()), name).catch(() => false);
                if (opened) say(tx('pr.openedViewer')); else download();
              } else if (mode === 'print') { printBlob(blob, download); say(tx('pr.printing')); } else download();
            } else say('');
            if (fails.length) dialog({ title: tx('pr.failedTitle'), message: tx('pr.failedMsg').replace('{list}', fails.join(', ')) });
          } catch (e) { say(''); dialog({ title: tx('pr.title'), message: e.message }); }
          finally { busy = false; btns.forEach(b => { b.disabled = false; }); }
        };
        const open = async () => {
          await load().catch(() => {});
          await ensure();
          prRoot.hidden = false;
          document.addEventListener('keydown', pKey, true);
          renderP();
          prRoot.focus();
        };
        const api = { open, addLib, addDeck, addCurrent, build, get items() { return items; }, get opts() { return opts; } };
        window.__studioPrinter = api;
        return api;
      })();
      const render = () => { renderSide(); renderMain(); };
      // Apri una carta: la carica nell'editor (come il ripristino) e chiude la libreria.
      const openCard = async c => {
        await close();
        try {
          await window.__studioLoadJSON(c.data);
          document.dispatchEvent(new Event('studio-restored'));
          await applySet(c);
          // Miniatura aggiornata con la carta appena aperta (e disegnata).
          settle().then(async () => { const t = LIB.thumb(); const fresh = await LIB.get('cards', c.key); if (t && fresh) await LIB.put('cards', { ...fresh, thumb: t }); }).catch(() => {});
        } catch (e) { dialog({ title: tx('lib.openFailed'), message: c.key }); }
      };
      const ask = async (title, value) => dialog({ title, message: '', input: value, ok: tx('ui.salva'), cancel: tx('ui.annulla') });
      const freeName = base => { let n = 1, k = base; const keys = new Set(cards.map(x => x.key)); while (keys.has(k)) k = base + ' (' + n++ + ')'; return k; };
      const cardMenu = (btn, c) => {
        if (openPop && openPop.anchor === btn) { closePop(); return; }
        const pop = make('div', 'st-pop st-menu');
        const list = make('div', 'st-menu-list');
        const item = (label, fn, danger) => { const it = make('div', 'st-menu-item' + (danger ? ' st-lib-danger' : ''), label); it.setAttribute('role', 'menuitem'); it.onclick = () => { closePop(); fn(); }; list.append(it); };
        item(tx('lib.open'), () => openCard(c));
        item(tx('lib.rename'), async () => {
          const v = await ask(tx('lib.rename'), c.key);
          const name = v && v.trim();
          if (!name || name === c.key) return;
          if (cards.some(x => x.key === name)) { dialog({ title: tx('ui.nome_gia_usato'), message: tx('lib.nameTaken').replace('{name}', name) }); return; }
          await LIB.put('cards', { ...c, key: name, _info: undefined }); await LIB.del('cards', c.key); await refresh();
        });
        item(tx('lib.duplicate'), async () => { const { _info, ...rest } = c; await LIB.put('cards', { ...rest, key: freeName(c.key), updated: Date.now() }); await refresh(); });
        if (sets.length) item(tx('lib.move'), () => moveMenu(btn, c));
        item(tx('deck.addTo'), () => addToDeckMenu(btn, c));
        item(tx('pr.printCard'), async () => { printer.addLib(c); await close(); printer.open(); });
        item(tx('lib.delete'), async () => {
          const yes = await dialog({ title: tx('ui.eliminare_la_carta'), message: tx('save.deleteMsg').replace('{name}', c.key), ok: tx('ui.elimina'), cancel: tx('ui.annulla'), danger: true });
          if (yes) { await LIB.del('cards', c.key); await refresh(); }
        }, true);
        pop.append(list);
        showPop(pop, btn, 180);
      };
      const moveMenu = (btn, c) => {
        const pop = make('div', 'st-pop st-menu');
        const list = make('div', 'st-menu-list');
        [[null, tx('lib.noSet')], ...sets.map(x => [x.id, x.name])].forEach(([id, label]) => {
          const it = make('div', 'st-menu-item' + ((c.setId || null) === id ? ' st-current' : ''), label);
          it.onclick = async () => { closePop(); const { _info, ...rest } = c; await LIB.put('cards', { ...rest, setId: id }); await refresh(); };
          list.append(it);
        });
        pop.append(list);
        showPop(pop, btn, 200);
      };
      // Carta di un'espansione: codice, numero ("012/250"), anno e simbolo colorato per la sua rarità.
      const applySet = async c => {
        const x = c.setId && sets.find(y => y.id === c.setId);
        window.__studioCardSet = x ? x.id : null;
        if (!x) return;
        const put = (id, v) => { const el = document.querySelector(id); if (el && v != null) { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); } };
        put('#info-number', numbers(x.id).get(c.key) || '');
        if (x.code) put('#info-set', x.code.toUpperCase());
        if (x.year) put('#info-year', String(x.year));
        if (typeof bottomInfoEdited === 'function') bottomInfoEdited();
        if (x.symbol && typeof uploadSetSymbol === 'function') {
          const rar = String((document.querySelector('#info-rarity') || {}).value || 'C').trim().charAt(0).toUpperCase();
          const u = await colorize(x.symbol, RAR[rar] ? rar : 'C');
          if (u) uploadSetSymbol(u, 'resetSetSymbol');
        }
      };
      window.__studioApplySet = applySet;
      // Nuova espansione o modifica: nome, codice (fino a 5 lettere), anno, simbolo (un'immagine: i colori li fa Studio).
      const editSet = existing => new Promise(resolve => {
        const back = make('div', 'st-backdrop');
        const box = make('div', 'st-dialog st-lib-setdialog');
        box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
        box.append(make('h2', 'st-dialog-title', tx(existing ? 'lib.editSet' : 'lib.newSetTitle')));
        const field = (label, value, attrs = {}) => {
          const w = make('label', 'st-lib-field');
          const f = make('input', 'st-field'); f.type = 'text'; f.value = value || '';
          Object.assign(f, attrs);
          w.append(make('span', 'st-field-label', label), f);
          box.append(w);
          return f;
        };
        const name = field(tx('lib.setName'), existing?.name);
        const code = field(tx('lib.setCode'), existing?.code, { maxLength: 5 });
        const year = field(tx('lib.setYear'), existing?.year || new Date().getFullYear(), { inputMode: 'numeric', maxLength: 4 });
        let symbol = existing?.symbol || null;
        const symRow = make('div', 'st-lib-field');
        symRow.append(make('span', 'st-field-label', tx('lib.setSymbol')));
        const previews = make('div', 'st-lib-sympreview');
        const paintPrev = () => {
          previews.replaceChildren();
          if (!symbol) { previews.append(make('span', 'st-orow-hint', tx('lib.symbolNone'))); return; }
          ['C', 'U', 'R', 'M'].forEach(r => { const sp = make('span', 'st-lib-sym st-lib-sym-lg'); colorize(symbol, r).then(u => { if (u) { const i = make('img'); i.src = u; i.alt = ''; sp.append(i); } }); previews.append(sp); });
        };
        // Campo file: Studio lo trasforma nella sua zona "Trascina qui un'immagine / Scegli dalla cartella".
        const file = make('input'); file.type = 'file'; file.accept = 'image/svg+xml,image/png,image/webp,image/jpeg';
        file.onchange = () => {
          const fl = file.files && file.files[0]; if (!fl) return;
          const rd = new FileReader();
          rd.onload = () => { symbol = String(rd.result); paintPrev(); };
          rd.readAsDataURL(fl);
        };
        symRow.append(previews, file, make('span', 'st-orow-hint', tx('lib.symbolHint')));
        box.append(symRow);
        paintPrev();
        const row = make('div', 'st-dialog-actions');
        const done = v => { document.removeEventListener('keydown', onEsc, true); back.remove(); resolve(v); };
        if (existing) {
          const del = make('button', 'st-btn st-btn-danger st-lib-delset', tx('lib.deleteSet')); del.type = 'button';
          del.onclick = async () => {
            const yes = await dialog({ title: tx('lib.deleteSet'), message: tx('lib.deleteSetMsg').replace('{name}', existing.name), ok: tx('ui.elimina'), cancel: tx('ui.annulla'), danger: true });
            if (!yes) return;
            for (const c of cards.filter(c => c.setId === existing.id)) { const { _info, ...rest } = c; await LIB.put('cards', { ...rest, setId: null }); }
            await LIB.del('sets', existing.id);
            state.view = 'all'; done(null); refresh();
          };
          row.append(del);
        }
        const cancel = make('button', 'st-btn', tx('ui.annulla')); cancel.type = 'button'; cancel.onclick = () => done(null);
        const ok = make('button', 'st-btn st-btn-primary', tx('ui.salva')); ok.type = 'button';
        ok.onclick = async () => {
          if (!name.value.trim()) { name.focus(); return; }
          const x = { id: existing?.id || ('set-' + Date.now().toString(36)), created: existing?.created || Date.now(),
            name: name.value.trim(), code: code.value.trim().toUpperCase(), year: year.value.trim(), symbol };
          await LIB.put('sets', x);
          state.view = x.id; done(x); refresh();
        };
        row.append(cancel, ok);
        box.append(row);
        back.append(box);
        document.body.append(back);
        const onEsc = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); } };
        document.addEventListener('keydown', onEsc, true);
        name.focus();
      });
      const refresh = async () => { await load(); render(); };
      document.addEventListener('studio-library-changed', () => { if (!root.hidden) refresh(); });
      return {
        open: async () => { root.hidden = false; document.addEventListener('keydown', onKey, true); await refresh(); fillThumbs(); },
        close, refresh, root, state, sideEl: side, render, get sets() { return sets; }, get cards() { return cards; },
      };
    })();
    window.__studioLibraryUI = library;

    /* --- Barra delle azioni: sopra i link (Le mie carte, Importa, Nuova carta), sotto Scarica e Salva --- */
    const bar = make('div', 'st-bar');
    const links = make('div', 'st-bar-links'), main = make('div', 'st-bar-main');
    bar.append(links, main);
    const btn = (where, label, cls, fn) => { const b = make('button', cls, label); b.type = 'button'; b.onclick = fn; where.append(b); return b; };
    if (library) btn(links, tx('cards.button'), 'st-link', () => library.open());
    else if (myCards) btn(links, tx('cards.button'), 'st-link', () => myCards.open());
    if (importer) btn(links, tx('import.button'), 'st-link', () => importer.open());
    links.append(make('span', 'st-spacer'));
    // Lingua di Studio: sigla della lingua in uso, menu con le lingue pronte (la pagina si ricarica, la carta resta).
    const langBtn = btn(links, LANG === 'zhs' ? '简' : LANG === 'zht' ? '繁' : LANG.toUpperCase(), 'st-link st-bar-lang', () => {
      if (openPop && openPop.anchor === langBtn) { closePop(); return; }
      const pop = make('div', 'st-pop st-menu');
      const list = make('div', 'st-menu-list');
      window.__studioLanguages().filter(l => l.ready).forEach(l => {
        const it = make('div', 'st-menu-item' + (l.current ? ' st-current' : ''), l.name);
        it.setAttribute('role', 'menuitem'); it.lang = l.code === 'zhs' ? 'zh-Hans' : l.code === 'zht' ? 'zh-Hant' : l.code;
        it.onclick = () => { closePop(); if (!l.current) window.__studioSetLang(l.code); };
        list.append(it);
      });
      pop.append(list);
      showPop(pop, langBtn, 160);
    });
    langBtn.setAttribute('aria-label', tx('lang.label') + ': ' + (LANGUAGES.find(l => l[0] === LANG) || [, ''])[1]);
    langBtn.setAttribute('aria-haspopup', 'true');
    btn(links, tx('bar.new'), 'st-link st-bar-new', async () => {
      const ok = await dialog({ title: tx('bar.new'), message: tx('bar.newConfirm'), ok: tx('bar.new'), cancel: tx('bar.cancel'), danger: true });
      if (ok) { window.__studioNoAutosave = true; Promise.resolve(window.__studioClearAutosave && window.__studioClearAutosave()).finally(() => location.reload()); }
    });
    // Scarica: pulsante principale (PNG) e freccia con gli altri formati.
    const dl = make('div', 'st-split');
    btn(dl, tx('bar.download'), 'st-btn st-btn-primary', () => downloadCard());
    const caret = btn(dl, '', 'st-btn st-btn-primary st-split-caret', () => {
      if (openPop && openPop.anchor === caret) { closePop(); return; }
      const pop = make('div', 'st-pop st-menu');
      const list = make('div', 'st-menu-list');
      list.setAttribute('role', 'menu');
      [['bar.png', () => downloadCard()], ['bar.jpeg', () => downloadCard(false, true)], ['bar.newTab', () => downloadCard(true)], ['bar.printSheet', () => window.__studioPrinter?.open()]].forEach(([k, fn]) => {
        const it = make('div', 'st-menu-item', tx(k));
        it.setAttribute('role', 'menuitem');
        it.tabIndex = -1;
        it.onclick = () => { closePop(); fn(); };
        list.append(it);
      });
      pop.append(list);
      showPop(pop, caret, 220);
      // Il menu si apre sopra il pulsante, allineato a destra.
      const r = caret.getBoundingClientRect();
      pop.style.top = Math.max(8, r.top - pop.offsetHeight - 6) + 'px';
      pop.style.left = Math.max(8, r.right - pop.offsetWidth) + 'px';
    });
    caret.setAttribute('aria-label', tx('bar.more'));
    caret.setAttribute('aria-haspopup', 'menu');
    caret.innerHTML = chevron;
    main.append(dl);
    btn(main, tx('bar.save'), 'st-btn', () => saveCard());
    menu.append(bar);
    // Altezza reale della barra: serve alla riga fissa "Aggiungi alla carta" per stare subito sopra.
    const setBarH = () => { if (bar.offsetHeight) menu.style.setProperty('--st-bar-h', bar.offsetHeight + 'px'); };
    setBarH();
    requestAnimationFrame(setBarH);
    window.addEventListener('resize', setBarH);
    if (typeof ResizeObserver === 'function') new ResizeObserver(setBarH).observe(bar);
  }
  simplify();
})();
