// The round screen. Filled in by the next task; for now the Play button just redraws the board.
import { setRoundStarter } from './page';

setRoundStarter((app) => app.showBoard());
