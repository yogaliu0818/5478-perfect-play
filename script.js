const boardEl = document.querySelector('#board');
const turnLabel = document.querySelector('#turnLabel');
const statusText = document.querySelector('#statusText');
const feedEl = document.querySelector('#feed');
const checkedEl = document.querySelector('#statesChecked');
const latencyEl = document.querySelector('#latency');
const roundLabel = document.querySelector('#roundLabel');
const resultOverlay = document.querySelector('#resultOverlay');
const resultTitle = document.querySelector('#resultTitle');
const resultDetail = document.querySelector('#resultDetail');
const WIN_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
let board, gameOver, round = 1, statesChecked = 0, playerStarts = true, coreThinking = false;

function result(state) {
  for (const line of WIN_LINES) {
    if (state[line[0]] && state[line[0]] === state[line[1]] && state[line[1]] === state[line[2]]) return { winner: state[line[0]], line };
  }
  return state.every(Boolean) ? { winner: 'draw', line: [] } : null;
}

function minimax(state, isMaximizing, alpha = -Infinity, beta = Infinity, depth = 0) {
  statesChecked++;
  const outcome = result(state);
  if (outcome) return outcome.winner === 'o' ? 10 - depth : outcome.winner === 'x' ? depth - 10 : 0;
  const empty = state.map((v, i) => v ? -1 : i).filter(i => i >= 0);
  if (isMaximizing) {
    let best = -Infinity;
    for (const i of empty) { state[i] = 'o'; best = Math.max(best, minimax(state, false, alpha, beta, depth + 1)); state[i] = ''; alpha = Math.max(alpha, best); if (beta <= alpha) break; }
    return best;
  }
  let best = Infinity;
  for (const i of empty) { state[i] = 'x'; best = Math.min(best, minimax(state, true, alpha, beta, depth + 1)); state[i] = ''; beta = Math.min(beta, best); if (beta <= alpha) break; }
  return best;
}

function bestMove() {
  let score = -Infinity, move = -1;
  for (const i of board.map((v, n) => v ? -1 : n).filter(n => n >= 0)) {
    board[i] = 'o'; const current = minimax(board, false); board[i] = '';
    if (current > score) { score = current; move = i; }
  }
  return move;
}

function addFeed(message) {
  const time = new Date().toLocaleTimeString('en-GB', { hour12: false });
  const row = document.createElement('p'); row.innerHTML = `<time>${time}</time><span>${message}</span>`; feedEl.prepend(row);
  while (feedEl.children.length > 5) feedEl.lastElementChild.remove();
}

function render() {
  boardEl.innerHTML = '';
  board.forEach((value, index) => {
    const cell = document.createElement('button'); cell.className = `board-cell ${gameOver ? 'disabled' : ''}`; cell.dataset.index = index; cell.setAttribute('aria-label', `第 ${index + 1} 格`);
    if (value) { const symbol = document.createElement('span'); symbol.className = `symbol ${value}`; symbol.textContent = value.toUpperCase(); cell.append(symbol); }
    cell.addEventListener('click', onPlayerMove); boardEl.append(cell);
  });
  checkedEl.textContent = statesChecked.toLocaleString();
}

function finish(outcome) {
  gameOver = true; outcome.line.forEach(i => boardEl.children[i]?.classList.add('win-cell'));
  if (outcome.winner === 'x') { turnLabel.textContent = 'YOU WIN'; statusText.textContent = 'ANOMALY DETECTED / HUMAN VICTORY'; resultTitle.textContent = '你獲勝'; resultDetail.textContent = '人類突破了核心預測'; addFeed('Player found a winning line.'); }
  else if (outcome.winner === 'o') { turnLabel.textContent = 'CORE WINS'; statusText.textContent = 'OPTIMAL LINE EXECUTED'; resultTitle.textContent = '核心獲勝'; resultDetail.textContent = '最佳路徑已完成'; addFeed('Core secured the optimal result.'); }
  else { turnLabel.textContent = 'DRAW / PERFECT'; statusText.textContent = 'NO WINNER / LOGIC HOLDS'; resultTitle.textContent = '平局'; resultDetail.textContent = '完美防守，沒有勝負'; addFeed('No winning line. Perfect equilibrium.'); }
  resultOverlay.hidden = false;
}

function onPlayerMove(event) {
  const index = Number(event.currentTarget.dataset.index); if (gameOver || coreThinking || board[index]) return;
  board[index] = 'x'; render(); addFeed(`Input accepted at node ${String(index + 1).padStart(2, '0')}.`);
  let outcome = result(board); if (outcome) return finish(outcome);
  playCoreTurn();
}

function playCoreTurn() {
  coreThinking = true; turnLabel.textContent = 'CORE ANALYZING'; statusText.textContent = 'SEARCHING STATE SPACE...';
  const start = performance.now(); statesChecked = 0;
  setTimeout(() => { const move = bestMove(); if (move >= 0) board[move] = 'o'; latencyEl.innerHTML = `${Math.round(performance.now() - start)}<span> ms</span>`; render(); addFeed(`Optimal response selected: node ${String(move + 1).padStart(2, '0')}.`); const outcome = result(board); coreThinking = false; if (outcome) finish(outcome); else { turnLabel.textContent = 'YOUR TURN'; statusText.textContent = 'WAITING FOR INPUT'; } }, 260);
}

function reset() { board = Array(9).fill(''); gameOver = false; coreThinking = false; statesChecked = 0; resultOverlay.hidden = true; roundLabel.textContent = `ROUND ${String(round++).padStart(2, '0')}`; turnLabel.textContent = playerStarts ? 'YOUR TURN' : 'CORE TURN'; statusText.textContent = playerStarts ? 'WAITING FOR INPUT' : 'CORE INITIALIZING'; feedEl.innerHTML = `<p><time>00:00:00</time><span>${playerStarts ? 'CORE ready. Make your move.' : 'Core selected first move.'}</span></p>`; render(); if (!playerStarts) playCoreTurn(); }
document.querySelector('#resetBtn').addEventListener('click', reset); reset();
document.querySelector('#overlayReset').addEventListener('click', reset);
document.querySelectorAll('.mode-btn').forEach(button => button.addEventListener('click', () => { playerStarts = button.dataset.start === 'player'; document.querySelectorAll('.mode-btn').forEach(item => item.classList.toggle('active', item === button)); reset(); }));
