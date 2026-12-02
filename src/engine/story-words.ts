// Word lists for the story map.

const list = (words: string) => new Set(words.split(' '));
export const PARTICLES = list('de la del van von');
/** Class years, jobs and titles. Plurals match too. */
export const ROLES = list('freshman freshmen sophomore junior senior alumnus alumna mr mrs ms dr coach teacher principal superintendent professor emeritus counselor ' +
  'librarian custodian secretary adviser advisor director manager president treasurer commissioner representative editor editor-in-chief reporter writer ' +
  'photographer captain co-captain mayor governor gov senator sen congressman congresswoman rep dean trainer nurse ' +
  'trustee councilmember chancellor officer judge chair chef reverend ' +
  'student athlete player goalkeeper goalie quarterback midfielder forward defender pitcher catcher runner swimmer guard twin sister brother');
/** Part of a title, but not one alone. */
export const TITLE_PART = /^(?:Head|Vice|Assistant|Associate|Deputy)$/;
/** After "junior Spanish Literature", these mean it's no name. */
export const THING_AFTER = /^[ \u00a0](?:class|classes|course|essay|account|page|team|program|project|test|exam|teacher|student|fan|ticket|game|member|meeting)s?\b/;
export const ARTICLE = /^(?:the|an?)$/i;
export const PREPOSITION = /^(?:at|from|for|of|with|in|to|by|near|around)$/i;
export const SAID = /^[ \u00a0](?:(?:also|has|had)[ \u00a0])?(?:said|says)\b/;
/** Speech verbs other than said, after a quote: “It’s big,” Ito explained. */
export const SPEECH_AFTER = /^[ \u00a0](?:explained|added|noted|asked|recalled|replied|answered|joked|laughed|continued|admitted|agreed|shouted|whispered|wrote)\b/;
/** ", said senior Maya Brooks": someone else is speaking. */
export const SAID_OTHER = /^,[ \u00a0](?:said|says)[ \u00a0](?:\p{Ll}+[ \u00a0]){0,2}\p{Lu}/u;
/** Is this name the one who said something? */
export const saidBy = (text: string, start: number, end: number): boolean => SAID.test(text.slice(end, end + 20)) ||
  (/[”"][ \u00a0](?:said|says)[ \u00a0]$/.test(text.slice(Math.max(0, start - 7), start)) && /^(?:[.,;:!?]|$)/.test(text.slice(end)));
/** ", 17," or ", a senior": an age from 13 to 99, or a class year. */
export const AGE_OR_YEAR = /^, (?:an? (?:freshman|sophomore|junior|senior)\b(?![ \u00a0-](?:varsity|college|high))|(?:1[3-9]|[2-9]\d|freshman|sophomore|junior|senior)(?=[,.;)]|\s*$))/;
/** In "beat Menlo Atherton, 65," the number may be a score. */
export const BEFORE_SCORE = /\b(?:beat|beats|beating|beaten|defeat\w*|top(?:s|ped|ping)|edg(?:es?|ed|ing)|down(?:s|ed|ing)|upset\w*|swept|sweeps?|rout\w*|crush\w*|blank\w*|out(?:scor|last)\w*|trail\w*|lead|leads|led|scor(?:es?|ed|ing)|final|win|wins|won|lost|loss|losing|over|against|past|vs?)\b|\d[,;]?[ \u00a0]$/i;
export const NEXT_SCORE = /^[,;]? (?:(?:to|beat|beats|defeat\w*|topp\w*|edg\w*|over|lost|fell|won over)\b|\p{Lu}[\p{L}’' -]*,? \d)/u;
/** "By Maya Brooks, staff writer" alone on its line. */
export const BYLINE = /^By:?(?:[ \u00a0](?:\p{Lu}[\p{L}’'-]*|de|la|del|van|von|and|staff|writer|editor|reporter|photographer|columnist)[,.]?)+$/u;
/** Starts a photo caption or a credit. */
export const CAPTION = /^[([]?(?:photos?|captions?|cutline|courtesy of|(?:graphic|illustration|art|photo|video)s? by)\b/i;
/** A caption with its credit in it: "Maya Brooks runs. (Photo courtesy of Dana Lee)" */
export const CREDIT_INSIDE = /\((?:Photos?|Courtesy)\b/;
export const SUFFIX = /^(?:Jr|Sr|II|III|IV)$/;
/** "King Jr. Day" is more than the person. */
export const NAME_AFTER_SUFFIX = /^,?[ \u00a0](?:Jr|Sr|II|III|IV)\.?[ \u00a0]\p{Lu}/u;
export const GROUP_LAST = /^(?:League|Club|Council|Center|Festival|Classic|Academy|Week|Day|Night|Society|Fund|Association|Foundation|Award|Scholarship)$/;
/** Last words of places and groups: never a person, but not enough for a group. */
export const NOT_LAST_NAME = list('Society Fund Foundation Association Coalition Committee Union Network Organization Program Project Board Department District Team Class ' +
  'School College University Library Theater Theatre Gym Auditorium Stadium Field Park Court House Hall Building Church Hospital Museum Cafe Street St Avenue Ave Boulevard Blvd Road Drive Lane ' +
  'Valley Bay Beach City County Island Games Olympics Tournament Championship Championships Cup Bowl Award Awards Scholarship Prom Dance Football Basketball Soccer Volleyball Baseball Softball Tennis Devils Company Inc');
/** The ones above that are also surnames. */
export const SURNAMES = list('Park Street Church Hall Field House Lane');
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

export function isRole(word: string): boolean {
  const w = word.toLowerCase();
  return [w, w.slice(w.lastIndexOf('-') + 1)].some((x) => ROLES.has(roleName(x)));
}

/** The same for coach, Coach and coaches, but not for Mr. and Mrs. */
export function roleName(word: string): string {
  const w = word.toLowerCase();
  return [w, w.replace(/s$/, ''), w.replace(/es$/, '')].find((x) => ROLES.has(x)) ?? w;
}
