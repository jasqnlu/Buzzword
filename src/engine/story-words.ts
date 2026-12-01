// Word lists for the story map.

const list = (words: string) => new Set(words.split(' '));
export const PARTICLES = list('de la del van von');
/** Lowercase right before a name, one of these is enough. Plurals match too. */
export const STRONG_ROLES = list('freshman freshmen sophomore junior senior alumnus alumna mr mrs ms dr coach teacher principal superintendent professor emeritus counselor ' +
  'librarian custodian secretary adviser advisor director manager president treasurer commissioner representative editor editor-in-chief reporter writer ' +
  'photographer captain co-captain mayor governor gov senator sen congressman congresswoman rep dean trainer nurse ' +
  'trustee councilmember chancellor officer judge chair chef reverend');
export const WEAK_ROLES = list('student athlete player goalkeeper goalie quarterback midfielder forward defender pitcher catcher runner swimmer guard twin sister brother');
/** Part of a title, but not one alone. */
export const TITLE_PART = /^(?:Head|Vice|Assistant|Associate|Deputy)$/;
/** After "junior Spanish Literature", these mean it's no name. */
export const THING_AFTER = /^[ \u00a0](?:class|classes|course|essay|account|page|team|program|project|test|exam|teacher|student|fan|ticket|game|member|meeting)s?\b/;
export const ARTICLE = /^(?:the|an?)$/i;
export const PREPOSITION = /^(?:at|from|for|of|with|in|to|by)$/i;
export const SUFFIX = /^(?:Jr|Sr|II|III|IV)$/;
/** "King Jr. Day" is more than the person. */
export const NAME_AFTER_SUFFIX = /^,?[ \u00a0](?:Jr|Sr|II|III|IV)\.?[ \u00a0]\p{Lu}/u;
export const GROUP_LAST = /^(?:League|Club|Council|Center|Festival|Classic|Academy|Week|Day|Night)$/;
/** Last words of places and groups: never a person, but not enough for a group. */
export const NOT_LAST_NAME = list('Society Fund Foundation Association Coalition Committee Union Network Organization Program Project Board Department District Team Class ' +
  'School College University Library Theater Theatre Gym Auditorium Stadium Field Park Court House Hall Building Church Hospital Museum Cafe Street St Avenue Ave Boulevard Blvd Road Drive Lane ' +
  'Valley Bay Beach City County Island Games Olympics Tournament Championship Championships Cup Bowl Award Awards Prom Dance Football Basketball Soccer Volleyball Baseball Softball Tennis Devils Company Inc');
/** First words of places. */
export const NOT_FIRST_NAME = list('San Santa Los Las New North South East West United High Half');
export const CALENDAR = /^(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days?|January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Aug|Sept|Sep|Oct|Nov|Dec)$/;
/** Months that are also first names: the word after one is part of an unknown name. */
export const MONTH_NAME = /^(?:April|May|June|August|Jan)$/;
/** Words that start a sentence, so their capital says nothing. */
export const STARTERS = list('a an the i he she it we you they his her its our my your their this that these those who what when where why how which if then than and but or nor so yet for ' +
  'in on at by to of from with without after before during since until while as about over under between through among against like despite because although though once ' +
  'is are was were has have had do does did can could would should not no yes now today yesterday tonight later still also even only instead however meanwhile ' +
  'both each every many most some all another one two three four five six seven eight nine ten first last next finally recently usually sometimes often again here there former');

export const isStrongRole = (word: string) => hasRole(STRONG_ROLES, word);
export const isRole = (word: string) => isStrongRole(word) || hasRole(WEAK_ROLES, word);

function hasRole(roles: Set<string>, word: string): boolean {
  const w = word.toLowerCase();
  return [w, w.slice(w.lastIndexOf('-') + 1)].some((x) => roles.has(x) || (x.endsWith('s') && roles.has(x.slice(0, -1))));
}

/** The same for coach, Coach and coaches. */
export const roleName = (word: string) => word.toLowerCase().replace(/s$/, '');
