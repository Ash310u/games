// Word bank for drills: ~2300 common English words (plus a few dev terms),
// roughly ordered by frequency, with extra rare-letter words (q, z, x, j, k, v) so every key can be drilled.
const RAW = `the be to of and in that have it for not on with he as you do at this but his by from they we say her she or
an will my one all would there their what so up out if about who get which go me when make can like time no
just him know take people into year your good some could them see other than then now look only come its over
think also back after use two how our work first well way even new want because any these give day most us is
was are been has had were said did made find here thing many where much should through long down great little
own world still old life tell very hand high place hold turn while might next live small house point case home
again every part number group problem fact large need feel ask must leave last same play set run help start
show hear another few school mean move end begin seem state country keep write family bring always both
between under name never city system program question during government without lot become kind night head
side water room mother area money story month book eye job word business issue power service father thought
change line idea body moment level each read stop open real door face young sure woman try buy pay far early
food today car child order talk report stand believe allow lead understand watch follow create spend grow
offer remember love consider appear wait serve die send expect build stay fall cut reach kill remain suggest
raise pass sell require decide return explain hope develop carry break receive agree support hit produce eat
cover catch draw choose cause listen enjoy fill drive rise sign join walk win teach plan answer laugh visit
picture sport field doctor guy party team minute health person member law history art war result morning
reason research girl boy air teacher force education foot age policy music market sense nation college
interest death experience effect class control care development role effort rate heart drug leader light voice
wife police mind price decision son view town road arm difference value building action model season society
tax director position player record paper space ground form event official matter center couple site project
activity star table court oil situation cost industry figure street image phone data practice piece land
product wall patient worker news test movie north technology step baby computer type attention film tree
source hair window evidence population camera plant rule dog shoulder church chance able bad best better big
black certain clear close common dark deep different easy economic federal fine free full general happy hard
human important individual late legal likely local major medical military national natural necessary nice
personal physical political poor popular possible private public ready recent red right serious short similar
simple single social special strong true whole wrong white wide yellow blue green brown purple orange pink
gray quick quiet quite rapid rich safe sharp slow soft solid strange sweet thick thin tiny warm weak wild wise
empty heavy hungry lazy loud lucky proud angry brave calm clean cold cool crazy cruel curious dirty dry dull
eager fair famous fancy fast fresh funny gentle giant glad grand hot huge jolly lively lonely low mad mighty
modern narrow neat nervous noisy odd plain polite pretty proper rare rough round royal rude sad shy silly
smart smooth sore stiff super tall tender tight tough ugly upset useful vast wet wicked witty zany above
across against along among around before behind below beneath beside beyond despite except inside near off
onto outside past since toward until upon within quiz quilt queen query quest queue quote quota equal equip
square squad squeeze squirrel liquid unique request acquire aquarium antique technique frequent sequence
quarter quality quantity quartz quiver quack quaint qualify quarrel zero zone zoom zebra zest zinc zip zipper
zigzag zombie zoo hazy dizzy fuzzy jazz buzz fizz fizzy pizza puzzle dozen frozen freeze breeze sneeze maze
gaze haze blaze glaze graze prize size seize realize organize recognize citizen bronze horizon amazing amaze
blizzard wizard lizard hazard ozone razor bazaar dazzle drizzle nozzle muzzle sizzle zeal zealous zenith whiz
topaz waltz pretzel cozy breezy snooze ooze doze froze analyze apologize criticize emphasize minimize maximize
summarize utilize optimize zesty box fox six mix fix wax max sax hex text taxi exit exam exact excel excess
exchange excite exclude excuse exercise exhaust exhibit exist expand expense expert explode explore export
expose express extend extent extra extreme flex flux index relax reflex complex mixer fixed boxer toxic oxygen
galaxy luxury anxiety axis axe sixty sixth vortex syntax prefix suffix annex lynx onyx pixel proxy sphinx
tuxedo vixen jab jack jacket jail jam jar jaw jeans jelly jet jewel jog joint joke journal journey joy judge
juice jump jungle junior junk jury justice adjust inject object reject subject banjo cajole hijack jigsaw
jumbo jolt jockey jovial juggle jumble juniper key kit kid king kiss kitchen kite knee knife knock knot keen
kept kick kidney kettle kernel karma kayak ketchup kingdom knight knit knob koala skill skin skip sky bark
desk disk dusk fork hawk honk ink link milk monk neck oak park pork rock sack seek shock silk sink smoke snake
soak spark speak spike spoke stake stick stock stroke thank trick truck week wink woke yolk bake cake fake
lake rake wake bike hike pike poke broke awake basket blanket rocket pocket ticket bucket monkey turkey donkey
hockey cookie bakery vase vat veal veil vein velvet vendor venture verb verse version vessel vest veto via
vibe victim video village vine vinyl violin virus visa visual vital vivid vocal volume vote vow voyage avoid
cave carve curve dive five glove gold hive nerve oven river save seven shave shove sieve solve stove twelve
valve wave weave active agave alive arrive behave deliver devil diver driver eleven envy ever evil favor fever
flavor forever gravy heaven hover invite liver lover marvel naval novel novice oval prove provide raven ravine
review revive rival savvy server shiver silver slave sliver solvent survive travel trivia vacuum valid valley
vanish vapor yard yarn yawn yell yes yet yield yoga yogurt youth yummy army belly berry bury busy candy copy
cry daily dairy duty enemy entry fairy fly forty fry fury holy lady lay marry may navy obey penny pray pry ray
reply rely rusty slay sly spy study sunny tidy toy tray why worry pace pack page paid pain paint pair pale
palm pan panel panic pants parade parent pasta paste patch path patio pause paw peace peach peak pear pearl
pen pencil pepper perfect pet photo piano pick picnic pie pig pile pill pilot pin pine pipe pit plane planet
plate plum plus poem poet polar pole pond pony pool pop port pose post pot potato pour powder press pride
prince print proof pull pump punch pupil puppy purse push put apple cap clap cup drop dump grape lamp leap map
mop nap rope ship shop shape sleep slip snap soap soup sweep tape tip top trap trip wipe wrap sample purpose
suppose upper supper puppet hippo happen bag ball band bank bar barn base basic bat bath beach bead beak beam
bean bear beard beat bed bee beef beer bell belt bench bend bill bird birth bit bite blade blame blank blast
blend bless blind block blood blow board boat bold bone bonus boost boot border boss bottle bottom bounce bowl
brain branch brand bread brick bride bridge brief bright broad brother brush bubble budget bug bulb bulk bull
bunch burn burst bus bush butter button cabin cable cage call camp candle cane canvas captain card cargo
carpet cart cash castle cat cattle ceiling cell cent chain chair chalk champion chapter charge chart chase
cheap check cheek cheese chef cherry chest chicken chief chin chip choice chord circle claim clay clerk cliff
climb clock cloth cloud clown club coach coal coast coat code coffee coin collar color comb comfort comic cook
copper corn corner cotton couch cough count cousin crab crack craft crane crash cream crew crime crop cross
crowd crown crumb cupboard curtain cushion dance danger dash date dawn deal dear debt deck deer degree delay
demand dent depth design detail device dial diamond diary dinner dirt dish ditch doll dollar dome donor dot
dragon drain drama dream dress drift drill drink drum duck dust eagle earth edge egg elbow engine error escape
essay estate fabric factor fade faith false fame farm fashion fault fear feast feather fee fence ferry fiber
fiction fight file filter final finger finish fire fish fist flag flame flash flat fleet flesh flight float
flock flood floor flour flower fluid flute focus fog fold folk font forest forge fortune fossil frame fridge
friend frog frost fruit fuel fun fund fur future gain game gap garage garden garlic gas gate gear gem ghost
gift ginger glass globe glory glue goal goat golf goose gown grace grade grain grass grave gravel grid grief
grill grip guard guess guest guide guilt guitar gun habit hall hammer harbor harm hat hatch heat hedge height
hell helmet hero hill hint hip hole holiday honey hook horn horse host hotel hour hub hug humor hunt hurry ice
icon inch income insect iron island item ivory label lace ladder lamb lane laptop laser lawn layer leaf lean
leather lecture leg lemon lens lesson letter lever library lid lift limb limit linen lion lip list load loan
lobby lock log loop lord loss lounge luck lunch lung machine magic magnet mail mall manner marble march mark
mask mass master match meal meat medal melody melt memory menu mercy mess metal meter middle mile mill mine
mint mirror mist mobile mode moon motor mount mouse mouth mud mug muscle museum mystery nail napkin nature
needle nest net nickel noise noodle nose note notice nurse nut ocean office olive onion opera orbit orchard
organ outfit owner pad palace parcel parrot passage patent patrol pattern peanut pebble pedal permit pillow
pinch pirate pistol pitch plastic plot plug poetry poison poll porch portion poster pottery pouch prayer
prison profit prompt property prose protein pudding pulse pyramid rabbit race rack radar radio rail rain rally
ramp ranch range rank recipe reef region relief rent resort rhythm ribbon rice riddle ridge rifle ring riot
ripple risk ritual robe robot rod roof root rose route row rubber rug ruin ruler rumor saddle safety sail
salad salt sand sauce sauna scale scarf scene scent scheme scope score scout scrap screen screw script sea
seal seat secret seed shade shadow shame shark sheep sheet shelf shell shelter shield shirt shoe shore shower
shrimp sidewalk sight signal silence sister skate sketch ski skull slice slide slope smile snack snow sock
sofa soil soldier song soul sound spade spell spice spider spine spirit sponge spoon spot spray spring sprout
stable stadium staff stage stair stamp steak steam steel stem sting stomach stone stool storm straw stream
string stripe studio style sugar suit summer summit sun supply surface swamp swan sweater swing sword symbol
tablet tail talent tank target task taste tea tear tent term terror theme theory thief thread throat thumb
thunder tide tiger tile timber tin tissue title toast toe toilet token tomato tone tongue tool tooth topic
torch tower track trade trail train trash treat tribe trophy trunk trust truth tube tunnel turtle twin
umbrella uncle union unit universe vacation van vehicle victory volcano wagon waist wallet wand wardrobe
warmth wasp wealth weapon weather web wedding weed wheat wheel whip whisper whistle widow width wing winter
wire witness wolf wool worm wound wreck wrist yacht absorb accept access accuse achieve adapt add admire admit
adopt advise afford aim alert alter amuse announce annoy apply approve argue arrange arrest assist assume
attach attack attempt attend attract balance ban bare bathe beg belong bet blink blush boast boil bolt bomb
borrow bow brake breathe bruise bump calculate cancel cheat chew chop click cling collect combine command
compare compete complain complete concern confess confuse connect contain continue correct crawl crush cure
curl cycle damage dare decay deceive declare decorate defeat defend define delete depend deny describe deserve
desire destroy detect differ dig direct disagree disappear discover dislike divide doubt drag drown earn
educate embrace employ encourage enter examine fail fasten fax fetch fit flap flee flow forgive found frighten
gather glow grab grate grease greet grin groan guarantee handle hang hate haunt heal heap hum identify ignore
imagine impress improve include increase influence inform injure insist install instruct intend interrupt
invent irritate kneel launch learn license lick lie lighten limp manage mate mend miss moan mourn multiply
murder nod observe obtain occur offend overflow owe paddle peck peel peep perform please polish possess preach
precede prefer prepare present preserve pretend prevent prick proceed promise protect puncture punish radiate
reduce reflect refuse regret reign rejoice release remind remove repair repeat replace rescue retire rhyme
rinse rob rot rub rush satisfy saw scare scatter scold scorch scrape scratch scream scribble scrub search
separate settle share shrug sigh sin sip slap smash smell snatch sniff snore soothe spare sparkle spill spoil
squash squeak squeal stain stare steer stir stitch store strap strengthen stretch strip stuff subtract succeed
suck suffer surprise surround suspect suspend switch tame tap tease telephone tempt terrify thaw tick tickle
tie tire touch tour tow trace transport tremble trot trouble tug tumble twist undress unfasten unite unlock
unpack untidy wail wander warn wash waste weigh welcome whine whirl wish wobble wonder wrestle wriggle almost
already although anyway anywhere away maybe often once perhaps quickly rather really seldom sometimes soon
together twice usually yesterday tomorrow tonight forward backward upward inward outward ahead apart aside
indeed instead later meanwhile nearly nowhere otherwise somewhat somewhere therefore thus whenever wherever
however besides else enough debug merge commit deploy client cache array boolean null hash stack graph node
async await mutex socket packet router parse lexer compile linker binary byte vector matrix tensor input
output buffer sort random cipher crypto vault config option param module package import method enum struct
trait macro lambda closure global static const`;

export const WORDS = RAW.split(/\s+/).filter(Boolean);
