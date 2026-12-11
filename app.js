(() => {
  const $ = id => document.getElementById(id);
  const labels = { himno: 'Himno', coro: 'Coro', cancion: 'Canción', escdominical: 'Escuela Dominical' };
  const config = window.CANCIONERO_CONFIG || {};
  const configured = config.supabaseUrl && config.supabaseAnonKey && !config.supabaseUrl.includes('TU-PROYECTO') && !config.supabaseAnonKey.includes('TU-CLAVE');
  let db, songs = [], worship = [], current = null, fontSize = 16, filter = 'todos';

  function setStatus(message, error = false) {
    $('estado').textContent = message;
    $('estado').className = 'status ' + (error ? 'error' : 'ok');
  }
  function showError(error) {
    console.error(error);
    setStatus('No se pudo sincronizar: ' + (error.message || 'error desconocido'), true);
  }
  function normalize(value) {
    return String(value || '').toLocaleLowerCase('es').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  async function loadData() {
    const [songResult, worshipResult] = await Promise.all([
      db.from('songs').select('*').order('created_at', { ascending: true }),
      db.from('worship_list').select('song_id, position').order('position', { ascending: true })
    ]);
    if (songResult.error) throw songResult.error;
    if (worshipResult.error) throw worshipResult.error;
    songs = songResult.data || [];
    worship = worshipResult.data || [];
    renderSongs(); renderWorship();
    setStatus('✅ Conectado: los cambios se comparten en línea.');
  }
  async function run(action) {
    if (!db) { setStatus('Falta configurar Supabase. Seguí los pasos de README.md.', true); return; }
    try { await action(); await loadData(); }
    catch (error) { showError(error); }
  }
  function button(text, className, handler) {
    const el = document.createElement('button'); el.type = 'button'; el.textContent = text;
    if (className) el.className = className; el.addEventListener('click', handler); return el;
  }
  function renderSongs() {
    const list = $('canciones'); list.replaceChildren();
    const query = normalize($('buscador').value.trim());
    const visible = songs.filter(song => {
      const matchesText = normalize([song.title, song.lyrics, song.key, song.bible_reference].join(' ')).includes(query);
      return matchesText && (filter === 'todos' || song.type === filter);
    });
    $('resumen').textContent = `Mostrando ${visible.length} de ${songs.length} canciones.`;
    if (!visible.length) { const empty = document.createElement('p'); empty.className = 'empty'; empty.textContent = 'No se encontraron canciones.'; list.append(empty); return; }
    visible.forEach(song => {
      const row = document.createElement('article'); row.className = 'song-card';
      const title = button('📜 ' + song.title, 'song-title', () => openSong(song.id));
      const actions = document.createElement('div'); actions.className = 'song-actions';
      const badge = document.createElement('span'); badge.className = 'badge ' + (labels[song.type] ? song.type : 'cancion'); badge.textContent = (labels[song.type] || 'Canción').toLocaleUpperCase('es');
      actions.append(badge, button('➕ Al Culto', 'compact green', () => addToWorship(song.id)));
      row.append(title, actions); list.append(row);
    });
  }
  function renderWorship() {
    const list = $('listaCulto'); list.replaceChildren();
    const items = worship.filter(item => songs.some(song => song.id === item.song_id));
    $('cultoVacio').classList.toggle('hidden', items.length > 0);
    items.forEach((item, index) => {
      const song = songs.find(value => value.id === item.song_id);
      const li = document.createElement('li');
      const title = button(`${index + 1}. ${song.title}`, '', () => openSong(song.id));
      const remove = button('❌', 'compact red', () => run(async () => {
        const { error } = await db.from('worship_list').delete().eq('song_id', song.id);
        if (error) throw error;
      }));
      remove.setAttribute('aria-label', 'Quitar del culto'); li.append(title, remove); list.append(li);
    });
  }
  function addToWorship(id) {
    if (worship.some(item => item.song_id === id)) { setStatus('Esta canción ya está en la lista del culto.', true); return; }
    run(async () => {
      const position = worship.reduce((max, item) => Math.max(max, item.position), -1) + 1;
      const { error } = await db.from('worship_list').insert({ song_id: id, position });
      if (error) throw error;
    });
  }
  function openSong(id) {
    current = songs.find(song => song.id === id); if (!current) return;
    $('vistaLista').classList.add('hidden'); $('vistaCancion').classList.remove('hidden');
    $('detalleTitulo').textContent = current.title;
    $('detalleTipo').textContent = labels[current.type] || 'Canción'; $('detalleTipo').className = 'badge ' + (labels[current.type] ? current.type : 'cancion');
    $('detalleTonalidad').textContent = current.key ? '🎼 Tonalidad: ' + current.key : '';
    $('detalleBase').textContent = current.bible_reference ? '📖 Base bíblica: ' + current.bible_reference : '';
    $('detalleNota').textContent = current.note ? '📝 Nota: ' + current.note : '';
    $('detalleLetra').textContent = current.lyrics; $('detalleLetra').style.fontSize = fontSize + 'px';
  }
  function closeForm() { $('formCancion').reset(); $('formCancion').classList.add('hidden'); $('formCancion').dataset.id = ''; $('tituloFormulario').textContent = '🎼 Agregar canción'; }
  function editSong() {
    if (!current) return;
    $('formCancion').dataset.id = current.id; $('tituloFormulario').textContent = '✏️ Editar canción';
    $('titulo').value = current.title; $('tipo').value = current.type; $('tonalidad').value = current.key || '';
    $('baseBiblica').value = current.bible_reference || ''; $('nota').value = current.note || ''; $('letra').value = current.lyrics;
    $('vistaCancion').classList.add('hidden'); $('vistaLista').classList.remove('hidden'); $('formCancion').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  $('formCancion').addEventListener('submit', event => {
    event.preventDefault();
    run(async () => {
      const id = $('formCancion').dataset.id;
      const song = { title: $('titulo').value.trim(), type: $('tipo').value, key: $('tonalidad').value.trim(), bible_reference: $('baseBiblica').value.trim(), note: $('nota').value.trim(), lyrics: $('letra').value.trim() };
      const result = id ? await db.from('songs').update(song).eq('id', id) : await db.from('songs').insert(song);
      if (result.error) throw result.error;
      closeForm();
      if (id) { $('vistaLista').classList.add('hidden'); $('vistaCancion').classList.remove('hidden'); }
    });
  });
  $('btnNueva').addEventListener('click', () => { closeForm(); $('formCancion').classList.remove('hidden'); $('titulo').focus(); });
  $('btnCancelar').addEventListener('click', closeForm);
  $('btnVolver').addEventListener('click', () => { $('vistaCancion').classList.add('hidden'); $('vistaLista').classList.remove('hidden'); current = null; });
  $('btnEditar').addEventListener('click', editSong);
  $('btnEliminar').addEventListener('click', () => {
    if (!current || !confirm('¿Estás seguro de eliminar esta canción?')) return;
    const id = current.id;
    run(async () => { const { error } = await db.from('songs').delete().eq('id', id); if (error) throw error; current = null; $('vistaCancion').classList.add('hidden'); $('vistaLista').classList.remove('hidden'); });
  });
  $('btnMas').addEventListener('click', () => { fontSize = Math.min(48, fontSize + 2); $('detalleLetra').style.fontSize = fontSize + 'px'; });
  $('btnMenos').addEventListener('click', () => { fontSize = Math.max(8, fontSize - 2); $('detalleLetra').style.fontSize = fontSize + 'px'; });
  $('buscador').addEventListener('input', renderSongs);
  $('btnFiltro').addEventListener('click', () => $('filtros').classList.toggle('hidden'));
  document.querySelectorAll('#filtros button').forEach(buttonEl => buttonEl.addEventListener('click', () => {
    filter = buttonEl.dataset.tipo; document.querySelectorAll('#filtros button').forEach(b => b.classList.toggle('selected', b === buttonEl));
    $('filtros').classList.add('hidden'); $('btnFiltro').textContent = '☰ Filtrar: ' + (filter === 'todos' ? 'Todas' : labels[filter]) + ' ▾'; renderSongs();
  }));

  if (!configured || !window.supabase) {
    setStatus('La página está publicada, pero falta conectar la base de datos. Seguí README.md para configurarla.', true);
  } else {
    db = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey);
    loadData().catch(showError);
    db.channel('cancionero-compartido').on('postgres_changes', { event: '*', schema: 'public', table: 'songs' }, () => loadData().catch(showError))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'worship_list' }, () => loadData().catch(showError)).subscribe(status => {
        if (status === 'CHANNEL_ERROR') setStatus('No se pudo iniciar la sincronización en tiempo real.', true);
      });
  }
})();
