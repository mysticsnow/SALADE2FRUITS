/* Group, equipment, use (s = resistance, m = conditioning, b = both), reps or seconds, English name.
   Uppercase D: two dumbbells. Lowercase d: one. ! impact, * technical, ~ per side. */
const groups={ch:'Pectoraux',ba:'Dos',sh:'Épaules',bi:'Biceps',tr:'Triceps',qu:'Quadriceps',ha:'Ischio-jambiers',gl:'Fessiers',ca:'Mollets',co:'Abdominaux',en:'Cardio'};
const gear={B:'Banc inclinable',D:'Haltères',K:'Kettlebell 20 kg',X:'Box 24″',E:'Bandes longues',M:'Mini-bands',R:'Corde à sauter',W:'Mur dégagé',F:'Espace au sol'};
const gearName={...gear,d:'Haltère'};
const raw=`
ch DB s 10 Dumbbell Bench Press
ba DB s 10 Chest Supported Dumbbell Row
qu D s 10 Dumbbell Front Squat
ha D s 10 Dumbbell Romanian Deadlift
sh D s 10 Dumbbell Shoulder Press
gl dB s 12 Dumbbell Hip Thrust
bi D s 10 Hammer Curl
tr d s 10 Overhead Dumbbell Triceps Extension
ch DB s 10 Incline Dumbbell Press
ch D s 10 Dumbbell Floor Press
ch DB s 12 Dumbbell Fly
ch DB s 12 Incline Dumbbell Fly
ch d s 12 Dumbbell Squeeze Press
ch dB~ s 8 Single-arm Dumbbell Bench Press
ch D~ s 8 Alternating Dumbbell Floor Press
ch E s 12 Resistance Band Chest Press
ch - b 8 Push-up
ch B b 10 Incline Push-up
ch B s 8 Decline Push-up
ch - b 8 Hand Release Push-up
ch - s 8 Wide Push-up
ch - s 6 Tempo Push-up
ch - b 10 Knee Push-up
ch E s 6 Banded Push-up
ch -* s 6 Archer Push-up
ba dB~ s 10 Single-arm Dumbbell Row
ba D b 10 Dumbbell Bent-over Row
ba D s 10 Underhand Dumbbell Row
ba D* b 6 Renegade Row
ba dB s 10 Dumbbell Pullover
ba K~ s 8 Single-arm Kettlebell Row
ba E b 15 Band Pull-apart
ba E s 12 Seated Band Row
ba E s 12 Bent-over Band Row
ba - b 10 Superman
ba - s 12 Reverse Snow Angel
ba - s 10 Prone Y Raise
ba DB s 12 Incline Reverse Fly
ba D s 12 Dumbbell Shrug
ba - s 10 Prone W Raise
sh D s 12 Dumbbell Lateral Raise
sh DB s 10 Seated Dumbbell Press
sh DB s 10 Arnold Press
sh D s 12 Dumbbell Reverse Fly
sh D s 10 Dumbbell Front Raise
sh D* m 8 Dumbbell Push Press
sh d~ b 6 Single-arm Dumbbell Shoulder Press
sh d~* m 5 Single-arm Dumbbell Push Press
sh E s 12 Band Lateral Raise
sh E s 10 Band Overhead Press
sh - b 6 Pike Push-up
sh X* s 6 Box Pike Push-up
sh W* s 3 Strict Handstand Push-up
sh W* s 2 Wall Walk
sh W* s 15s Wall Handstand Hold
sh - b 12 Plank Shoulder Tap
sh D s 8 Dumbbell Z Press
bi D s 10 Dumbbell Curl
bi DB s 10 Incline Dumbbell Curl
bi D s 10 Reverse Dumbbell Curl
bi dB~ s 10 Concentration Curl
bi D s 12 Alternating Dumbbell Curl
bi D s 10 Zottman Curl
bi E s 12 Band Biceps Curl
bi DB s 10 Dumbbell Spider Curl
bi D s 12 Cross Body Hammer Curl
tr DB s 10 Dumbbell Skull Crusher
tr DB s 10 Close Grip Dumbbell Bench Press
tr d~ s 10 Dumbbell Triceps Kickback
tr D s 10 Dumbbell Floor Skull Crusher
tr E s 12 Band Overhead Triceps Extension
tr - s 8 Diamond Push-up
tr - b 8 Close Grip Push-up
tr - s 8 Bodyweight Triceps Extension
qu - b 14 Air Squat
qu K b 8 Kettlebell Goblet Squat
qu d b 10 Dumbbell Goblet Squat
qu DB~ s 8 Dumbbell Bulgarian Split Squat
qu B~ s 8 Bulgarian Split Squat
qu D~ s 8 Dumbbell Split Squat
qu -~ s 10 Split Squat
qu D b 10 Alternating Dumbbell Reverse Lunge
qu - b 12 Alternating Reverse Lunge
qu - b 12 Forward Lunge
qu DF s 12 Dumbbell Walking Lunge
qu F m 14 Walking Lunge
qu - b 10 Lateral Lunge
qu d s 10 Dumbbell Lateral Lunge
qu X b 8 Box Step-up
qu X b 8 Box Step-over
qu X! m 6 Box Jump
qu X!* m 6 Box Jump-over
qu X!* m 4 Burpee Box Jump-over
qu -! m 8 Jump Squat
qu -! m 10 Jumping Lunge
qu W b 30s Wall Sit
qu - s 10 Tempo Air Squat
qu E s 12 Band Squat
qu M s 12 Mini Band Squat
qu D* m 6 Dumbbell Thruster
qu d* m 8 Single Dumbbell Thruster
qu X s 10 Box Squat
ha K b 10 Kettlebell Deadlift
ha D b 10 Dumbbell Deadlift
ha D~ s 8 B-stance Dumbbell Romanian Deadlift
ha d~ s 8 Single-leg Dumbbell Romanian Deadlift
ha -~ s 10 Single-leg Romanian Deadlift
ha - b 12 Good Morning
ha E s 12 Banded Good Morning
ha - s 6 Hamstring Walkout
ha K* m 10 Russian Kettlebell Swing
ha d* m 10 Dumbbell Swing
ha E s 12 Band Romanian Deadlift
gl - b 14 Glute Bridge
gl -~ s 10 Single-leg Glute Bridge
gl d s 12 Dumbbell Glute Bridge
gl B s 12 Hip Thrust
gl B~ s 8 Single-leg Hip Thrust
gl d s 12 Dumbbell Sumo Squat
gl K b 10 Kettlebell Sumo Deadlift
gl M s 15 Banded Glute Bridge
gl M~ s 12 Banded Clamshell
gl M b 16 Lateral Band Walk
gl M b 16 Monster Walk
gl -~ s 12 Donkey Kick
gl -~ s 12 Fire Hydrant
gl - s 15 Frog Pump
gl -~ s 12 Side Lying Leg Raise
ca - b 18 Standing Calf Raise
ca D s 15 Dumbbell Calf Raise
ca DB s 15 Seated Dumbbell Calf Raise
ca -~ s 12 Single-leg Calf Raise
co - b 12 Sit-up
co - b 30s Plank
co -~ s 20s Side Plank
co - b 20s Hollow Hold
co - b 10 Hollow Rock
co - b 8 V-up
co - b 10 Tuck-up
co - b 12 Dead Bug
co - b 12 Bird Dog
co - b 16 Bicycle Crunch
co - b 16 Russian Twist
co d s 16 Dumbbell Russian Twist
co - b 12 Reverse Crunch
co - b 10 Lying Leg Raise
co - b 20s Flutter Kicks
co - b 16 Heel Taps
co - b 12 Crunch
co d s 10 Weighted Crunch
co d~ b 20s Suitcase March
co D b 30s Farmers March
co K~ s 20s Kettlebell Suitcase Hold
co - b 10 Plank Up-down
co - b 20s Bear Plank
co F m 20s Bear Crawl
co - b 10 Plank Hip Dip
en -! m 30 Jumping Jacks
en - m 20 Step Jacks
en -! m 6 Burpee
en - m 6 Step-back Burpee
en - m 20 Mountain Climbers
en - m 16 Cross-body Mountain Climbers
en -! m 25s High Knees
en - m 25s March in Place
en - m 30s Shadow Boxing
en -! m 14 Skater Jumps
en - m 12 Skater Steps
en - m 5 Inchworm
en -! m 8 Squat Thrust
en -! m 20 Line Hops
en -! m 16 Plank Jacks
en -! m 25s Butt Kicks
en R! m 30s Single Unders
en R!* m 20s Double Unders
en d* m 8 Alternating Dumbbell Snatch
en D* m 6 Dumbbell Hang Power Clean
en D* m 5 Dumbbell Clean and Jerk
en D!* m 4 Devil Press
en d!* m 4 Single-arm Devil Press
en D* m 6 Dumbbell Push Jerk
en d* m 8 Alternating Dumbbell Hang Clean
en - m 10 Squat to Knee Raise
en - m 25s Fast March
ba - f 45s Cat-Cow
sh - f 45s Shoulder Circles
gl - f 45s 90/90 Hip Switch
ba - f 45s Open Book
qu - f 45s Standing Quad Stretch
gl - f 45s Seated Figure Four Stretch
ba - f 45s Child’s Pose
sh - f 45s Cross-body Shoulder Stretch
co - f 45s Diaphragmatic Breathing
en - f 45s Easy March
ha - f 45s Seated Hamstring Stretch
ca - f 45s Ankle Circles
`.trim();
const list=raw.split('\n').map((line,i)=>{
 const [g,k,use,n,...words]=line.split(' '),eq=k.replace(/[^A-Zd]/g,'');
 return {id:i,g,k,eq,use,n:parseInt(n),sec:n.endsWith('s'),name:words.join(' '),one:k.includes('~'),impact:k.includes('!'),tech:k.includes('*'),db:/[Dd]/.test(eq)}
});
const E=id=>list[id];
const equipment=e=>[...e.eq].map(k=>gearName[k]).join(' · ')||'Poids du corps';
