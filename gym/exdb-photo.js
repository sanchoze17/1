// Настоящие фото упражнений и тренажёров: Free Exercise DB (github.com/yuhonas/free-exercise-db), общественное достояние (Unlicense).
(function(){
const DB = window.EX_DB; const BY = Object.fromEntries(DB.map(e => [e.id, e]));
const PHOTO = {"n012": ["fx/Leverage_Iso_Row_0.jpg", "fx/Leverage_Iso_Row_1.jpg"], "bk02": ["fx/Leverage_High_Row_0.jpg", "fx/Leverage_High_Row_1.jpg"], "n014": ["fx/Lying_T-Bar_Row_0.jpg", "fx/Lying_T-Bar_Row_1.jpg"], "bk29": ["fx/T-Bar_Row_with_Handle_0.jpg", "fx/T-Bar_Row_with_Handle_1.jpg"], "bk28": ["fx/One-Arm_Long_Bar_Row_0.jpg", "fx/One-Arm_Long_Bar_Row_1.jpg"], "n011": ["fx/Smith_Machine_Bent_Over_Row_0.jpg", "fx/Smith_Machine_Bent_Over_Row_1.jpg"], "n001": ["fx/One_Arm_Lat_Pulldown_0.jpg", "fx/One_Arm_Lat_Pulldown_1.jpg"], "n005": ["fx/Kneeling_Single-Arm_High_Pulley_Row_0.jpg", "fx/Kneeling_Single-Arm_High_Pulley_Row_1.jpg"], "bk06": ["fx/Kneeling_High_Pulley_Row_0.jpg", "fx/Kneeling_High_Pulley_Row_1.jpg"], "n015": ["fx/Seated_One-arm_Cable_Pulley_Rows_0.jpg", "fx/Seated_One-arm_Cable_Pulley_Rows_1.jpg"], "bk30": ["fx/Lying_Cambered_Barbell_Row_0.jpg", "fx/Lying_Cambered_Barbell_Row_1.jpg"], "n009": ["fx/Dumbbell_Incline_Row_0.jpg", "fx/Dumbbell_Incline_Row_1.jpg"], "bk33": ["fx/Alternating_Kettlebell_Row_0.jpg", "fx/Alternating_Kettlebell_Row_1.jpg"], "bk32": ["fx/Alternating_Renegade_Row_0.jpg", "fx/Alternating_Renegade_Row_1.jpg"], "bk35": ["fx/Suspended_Row_0.jpg", "fx/Suspended_Row_1.jpg"], "bk08": ["fx/Weighted_Pull_Ups_0.jpg", "fx/Weighted_Pull_Ups_1.jpg"], "bk04": ["fx/Wide-Grip_Pulldown_Behind_The_Neck_0.jpg", "fx/Wide-Grip_Pulldown_Behind_The_Neck_1.jpg"], "n003": ["fx/Close-Grip_Front_Lat_Pulldown_0.jpg", "fx/Close-Grip_Front_Lat_Pulldown_1.jpg"], "bk27": ["fx/Low_Pulley_Row_To_Neck_0.jpg", "fx/Low_Pulley_Row_To_Neck_1.jpg"], "n007": ["fx/One-Arm_Dumbbell_Row_0.jpg", "fx/One-Arm_Dumbbell_Row_1.jpg"], "n008": ["fx/Bent_Over_Two-Dumbbell_Row_0.jpg", "fx/Bent_Over_Two-Dumbbell_Row_1.jpg"], "ch01": ["fx/Leverage_Chest_Press_0.jpg", "fx/Leverage_Chest_Press_1.jpg"], "ch20": ["fx/Leverage_Incline_Chest_Press_0.jpg", "fx/Leverage_Incline_Chest_Press_1.jpg"], "ch04": ["fx/Leverage_Decline_Chest_Press_0.jpg", "fx/Leverage_Decline_Chest_Press_1.jpg"], "ch05": ["fx/Machine_Bench_Press_0.jpg", "fx/Machine_Bench_Press_1.jpg"], "ch08": ["fx/Svend_Press_0.jpg", "fx/Svend_Press_1.jpg"], "ch10": ["fx/Standing_Cable_Chest_Press_0.jpg", "fx/Standing_Cable_Chest_Press_1.jpg"], "n024": ["fx/Cable_Chest_Press_0.jpg", "fx/Cable_Chest_Press_1.jpg"], "ch21": ["fx/Incline_Cable_Chest_Press_0.jpg", "fx/Incline_Cable_Chest_Press_1.jpg"], "ch41": ["fx/Dip_Machine_0.jpg", "fx/Dip_Machine_1.jpg"], "ch52": ["fx/Suspended_Push-Up_0.jpg", "fx/Suspended_Push-Up_1.jpg"], "ch06": ["fx/Floor_Press_0.jpg", "fx/Floor_Press_1.jpg"], "n025": ["fx/Smith_Machine_Decline_Press_0.jpg", "fx/Smith_Machine_Decline_Press_1.jpg"], "n022": ["fx/Dumbbell_Floor_Press_0.jpg", "fx/Dumbbell_Floor_Press_1.jpg"], "n020": ["fx/Low_Cable_Crossover_0.jpg", "fx/Low_Cable_Crossover_1.jpg"], "n021": ["fx/Single-Arm_Cable_Crossover_0.jpg", "fx/Single-Arm_Cable_Crossover_1.jpg"], "ch51": ["fx/Incline_Push-Up_0.jpg", "fx/Incline_Push-Up_1.jpg"], "n039": ["fx/Leverage_Shoulder_Press_0.jpg", "fx/Leverage_Shoulder_Press_1.jpg"], "sh04": ["fx/Seated_Cable_Shoulder_Press_0.jpg", "fx/Seated_Cable_Shoulder_Press_1.jpg"], "sh05": ["fx/Push_Press_0.jpg", "fx/Push_Press_1.jpg"], "sh02": ["fx/Standing_Bradford_Press_0.jpg", "fx/Standing_Bradford_Press_1.jpg"], "n034": ["fx/Reverse_Machine_Flyes_0.jpg", "fx/Reverse_Machine_Flyes_1.jpg"], "sh60": ["fx/External_Rotation_with_Cable_0.jpg", "fx/External_Rotation_with_Cable_1.jpg"], "sh61": ["fx/External_Rotation_0.jpg", "fx/External_Rotation_1.jpg"], "sh62": ["fx/External_Rotation_with_Band_0.jpg", "fx/External_Rotation_with_Band_1.jpg"], "n035": ["fx/Face_Pull_0.jpg", "fx/Face_Pull_1.jpg"], "n032": ["fx/Lateral_Raise_-_With_Bands_0.jpg", "fx/Lateral_Raise_-_With_Bands_1.jpg"], "sh01": ["fx/Standing_Barbell_Press_Behind_Neck_0.jpg", "fx/Standing_Barbell_Press_Behind_Neck_1.jpg"], "sh40": ["fx/Seated_Bent-Over_Rear_Delt_Raise_0.jpg", "fx/Seated_Bent-Over_Rear_Delt_Raise_1.jpg"], "n037": ["fx/Standing_Military_Press_0.jpg", "fx/Standing_Military_Press_1.jpg"], "sh07": ["fx/Handstand_Push-Ups_0.jpg", "fx/Handstand_Push-Ups_1.jpg"], "sh50": ["fx/Upright_Row_-_With_Bands_0.jpg", "fx/Upright_Row_-_With_Bands_1.jpg"], "sh23": ["fx/One-Arm_Incline_Lateral_Raise_0.jpg", "fx/One-Arm_Incline_Lateral_Raise_1.jpg"], "n045": ["fx/Leverage_Shrug_0.jpg", "fx/Leverage_Shrug_1.jpg"], "tr03": ["fx/Calf-Machine_Shoulder_Shrug_0.jpg", "fx/Calf-Machine_Shoulder_Shrug_1.jpg"], "tr04": ["fx/Upright_Row_-_With_Bands_0.jpg", "fx/Upright_Row_-_With_Bands_1.jpg"], "bi01": ["fx/Machine_Bicep_Curl_0.jpg", "fx/Machine_Bicep_Curl_1.jpg"], "bi02": ["fx/Incline_Hammer_Curls_0.jpg", "fx/Incline_Hammer_Curls_1.jpg"], "bi06": ["fx/Spider_Curl_0.jpg", "fx/Spider_Curl_1.jpg"], "tc02": ["fx/Machine_Triceps_Extension_0.jpg", "fx/Machine_Triceps_Extension_1.jpg"], "tc08": ["fx/Close-Grip_Dumbbell_Press_0.jpg", "fx/Close-Grip_Dumbbell_Press_1.jpg"], "n050": ["fx/Reverse_Barbell_Curl_0.jpg", "fx/Reverse_Barbell_Curl_1.jpg"], "qd09": ["fx/Kettlebell_Pistol_Squat_0.jpg", "fx/Kettlebell_Pistol_Squat_1.jpg"], "n071": ["fx/Smith_Machine_Stiff-Legged_Deadlift_0.jpg", "fx/Smith_Machine_Stiff-Legged_Deadlift_1.jpg"], "n061": ["fx/Smith_Single-Leg_Split_Squat_0.jpg", "fx/Smith_Single-Leg_Split_Squat_1.jpg"], "n062": ["fx/Goblet_Squat_0.jpg", "fx/Goblet_Squat_1.jpg"], "n066": ["fx/Single-Leg_Leg_Extension_0.jpg", "fx/Single-Leg_Leg_Extension_1.jpg"], "hm05": ["fx/Glute_Ham_Raise_0.jpg", "fx/Glute_Ham_Raise_1.jpg"], "hm04": ["fx/Platform_Hamstring_Slides_0.jpg", "fx/Platform_Hamstring_Slides_1.jpg"], "hm03": ["fx/Seated_Band_Hamstring_Curl_0.jpg", "fx/Seated_Band_Hamstring_Curl_1.jpg"], "hm11": ["fx/Band_Good_Morning_0.jpg", "fx/Band_Good_Morning_1.jpg"], "n077": ["fx/Natural_Glute_Ham_Raise_0.jpg", "fx/Natural_Glute_Ham_Raise_1.jpg"], "n072": ["fx/Stiff-Legged_Barbell_Deadlift_0.jpg", "fx/Stiff-Legged_Barbell_Deadlift_1.jpg"], "n086": ["fx/Reverse_Hyperextension_0.jpg", "fx/Reverse_Hyperextension_1.jpg"], "gl02": ["fx/Pull_Through_0.jpg", "fx/Pull_Through_1.jpg"], "n080": ["fx/Barbell_Hip_Thrust_0.jpg", "fx/Barbell_Hip_Thrust_1.jpg"], "n084": ["fx/Single_Leg_Glute_Bridge_0.jpg", "fx/Single_Leg_Glute_Bridge_1.jpg"], "gl03": ["fx/Glute_Kickback_0.jpg", "fx/Glute_Kickback_1.jpg"], "n087": ["fx/Sumo_Deadlift_0.jpg", "fx/Sumo_Deadlift_1.jpg"], "qd10": ["fx/Trap_Bar_Deadlift_0.jpg", "fx/Trap_Bar_Deadlift_1.jpg"], "lb03": ["fx/Leverage_Deadlift_0.jpg", "fx/Leverage_Deadlift_1.jpg"], "lb01": ["fx/Rack_Pulls_0.jpg", "fx/Rack_Pulls_1.jpg"], "n107": ["fx/Trap_Bar_Deadlift_0.jpg", "fx/Trap_Bar_Deadlift_1.jpg"], "n095": ["fx/Ab_Crunch_Machine_0.jpg", "fx/Ab_Crunch_Machine_1.jpg"], "ab03": ["fx/Ab_Roller_0.jpg", "fx/Ab_Roller_1.jpg"], "ab04": ["fx/Russian_Twist_0.jpg", "fx/Russian_Twist_1.jpg"], "ab08": ["fx/Dead_Bug_0.jpg", "fx/Dead_Bug_1.jpg"], "ab02": ["fx/Reverse_Crunch_0.jpg", "fx/Reverse_Crunch_1.jpg"], "n100": ["fx/Pallof_Press_0.jpg", "fx/Pallof_Press_1.jpg"], "n096": ["fx/Hanging_Leg_Raise_0.jpg", "fx/Hanging_Leg_Raise_1.jpg"], "n098": ["fx/Plank_0.jpg", "fx/Plank_1.jpg"], "fa01": ["fx/Seated_Palm-Up_Barbell_Wrist_Curl_0.jpg", "fx/Seated_Palm-Up_Barbell_Wrist_Curl_1.jpg"], "fa02": ["fx/Seated_Palms-Down_Barbell_Wrist_Curl_0.jpg", "fx/Seated_Palms-Down_Barbell_Wrist_Curl_1.jpg"], "fa03": ["fx/Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl_0.jpg", "fx/Seated_One-Arm_Dumbbell_Palms-Up_Wrist_Curl_1.jpg"], "fa04": ["fx/Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl_0.jpg", "fx/Seated_One-Arm_Dumbbell_Palms-Down_Wrist_Curl_1.jpg"], "fa05": ["fx/Cable_Wrist_Curl_0.jpg", "fx/Cable_Wrist_Curl_1.jpg"], "fa06": ["fx/Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl_0.jpg", "fx/Standing_Palms-Up_Barbell_Behind_The_Back_Wrist_Curl_1.jpg"], "fa07": ["fx/Wrist_Roller_0.jpg", "fx/Wrist_Roller_1.jpg"], "fa09": ["fx/Dumbbell_Lying_Supination_0.jpg", "fx/Dumbbell_Lying_Supination_1.jpg"], "n048": ["fx/Farmers_Walk_0.jpg", "fx/Farmers_Walk_1.jpg"]};
for (const [id, img] of Object.entries(PHOTO)){ const e = BY[id]; if (!e) continue; e.img = img; e.sim = false; e.photo = true; }
const ADD = [
{
"id": "ph01",
"n": "Тяга нижнего блока сидя на возвышении",
"en": "Elevated Cable Row",
"g": "back",
"s": "row",
"e": "cable",
"m": "compound",
"img": [
"fx/Elevated_Cable_Rows_0.jpg",
"fx/Elevated_Cable_Rows_1.jpg"
],
"from": null,
"c": "Сидишь на скамье или подставке, тянешь к поясу с большей амплитудой.",
"st": [
"Сядь на подставку перед нижним блоком.",
"Наклонись вперёд, растяни спину.",
"Тяни рукоять к поясу.",
"Верни."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph02",
"n": "Тяга прямыми руками на блоке лёжа на наклонной",
"en": "Cable Incline Pushdown",
"g": "back",
"s": "pullover",
"e": "cable",
"m": "isolation",
"img": [
"fx/Cable_Incline_Pushdown_0.jpg",
"fx/Cable_Incline_Pushdown_1.jpg"
],
"from": null,
"c": "Лёжа на наклонной скамье спиной к блоку, тянешь прямыми руками к бёдрам.",
"st": [
"Ляг на наклонную, верхний блок за головой.",
"Возьми гриф прямыми руками.",
"Тяни к бёдрам.",
"Верни."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph03",
"n": "Широкая тяга сверху в рычажном тренажёре (Хаммер Wide Pulldown)",
"en": "Iso-Lateral Wide Pulldown",
"g": "back",
"s": "vertical",
"e": "machine",
"m": "compound",
"img": null,
"from": "0097",
"c": "Широкие рукояти, тянешь локти вниз и в стороны.",
"st": [
"Сядь, бёдра под валиками.",
"Возьмись за широкие рукояти.",
"Тяни вниз, локти в стороны.",
"Верни вверх."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "ph04",
"n": "Тяга грифа в углу двумя руками стоя сбоку",
"en": "Bent Over Two-Arm Long Bar Row",
"g": "back",
"s": "row",
"e": "barbell",
"m": "compound",
"img": [
"fx/Bent_Over_Two-Arm_Long_Bar_Row_0.jpg",
"fx/Bent_Over_Two-Arm_Long_Bar_Row_1.jpg"
],
"from": null,
"c": "Гриф в углу, держишь за конец двумя руками.",
"st": [
"Встань над грифом, наклонись.",
"Возьми конец грифа двумя руками.",
"Тяни к животу.",
"Опусти."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph10",
"n": "Сходящийся жим в блочном тренажёре",
"en": "Converging Chest Press Machine",
"g": "chest",
"s": "press",
"e": "machine",
"m": "compound",
"img": null,
"from": "0066",
"c": "Рукояти сходятся к центру, вес на штифте.",
"st": [
"Выставь вес, сядь.",
"Выжми рукояти вперёд и внутрь.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "ph11",
"n": "Сведение рук в тренажёре на наклонной (на верх груди)",
"en": "Incline Pec Fly Machine",
"g": "chest",
"s": "fly",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0047",
"c": "Тренажёр-бабочка с наклонной спинкой.",
"st": [
"Сядь, руки на рукоятях.",
"Сведи руки вверх перед лицом.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "ph12",
"n": "Железный крест на блоках",
"en": "Cable Iron Cross",
"g": "chest",
"s": "fly",
"e": "cable",
"m": "isolation",
"img": [
"fx/Cable_Iron_Cross_0.jpg",
"fx/Cable_Iron_Cross_1.jpg"
],
"from": null,
"c": "Руки идут сверху вниз и сводятся перед бёдрами.",
"st": [
"Встань между верхними блоками.",
"Сведи руки вниз перед собой.",
"Верни."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph20",
"n": "Махи в стороны в тренажёре стоя",
"en": "Standing Lateral Raise Machine",
"g": "shoulders",
"s": "lateral",
"e": "machine",
"m": "isolation",
"img": null,
"from": "n031",
"c": "Стоишь лицом к тренажёру, подушки снаружи локтей.",
"st": [
"Встань, локти под подушками.",
"Подними руки в стороны.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "ph21",
"n": "Махи в стороны на блоке сидя",
"en": "Cable Seated Lateral Raise",
"g": "shoulders",
"s": "lateral",
"e": "cable",
"m": "isolation",
"img": [
"fx/Cable_Seated_Lateral_Raise_0.jpg",
"fx/Cable_Seated_Lateral_Raise_1.jpg"
],
"from": null,
"c": "Сидя между нижними блоками, без раскачки.",
"st": [
"Сядь между нижних блоков.",
"Подними руки в стороны.",
"Опусти."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph22",
"n": "Тяга каната на заднюю дельту",
"en": "Cable Rope Rear Delt Row",
"g": "shoulders",
"s": "rear",
"e": "cable",
"m": "isolation",
"img": [
"fx/Cable_Rope_Rear-Delt_Rows_0.jpg",
"fx/Cable_Rope_Rear-Delt_Rows_1.jpg"
],
"from": null,
"c": "Канат на уровне груди, локти высоко.",
"st": [
"Встань к блоку с канатом.",
"Тяни к шее, локти в стороны.",
"Верни."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph23",
"n": "Тяга к подбородку одной рукой в Смите",
"en": "Smith One-Arm Upright Row",
"g": "shoulders",
"s": "upright",
"e": "smith",
"m": "isolation",
"img": [
"fx/Smith_Machine_One-Arm_Upright_Row_0.jpg",
"fx/Smith_Machine_One-Arm_Upright_Row_1.jpg"
],
"from": null,
"c": "Стоишь боком к грифу Смита.",
"st": [
"Встань боком к грифу.",
"Тяни гриф вверх вдоль тела.",
"Опусти."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph24",
"n": "Жим «джаммер» в лендмайне",
"en": "Landmine Linear Jammer",
"g": "shoulders",
"s": "press",
"e": "barbell",
"m": "compound",
"img": [
"fx/Landmine_Linear_Jammer_0.jpg",
"fx/Landmine_Linear_Jammer_1.jpg"
],
"from": null,
"c": "Толчок ногами и жим конца грифа вверх-вперёд.",
"st": [
"Держи конец грифа у плеч.",
"Слегка присядь.",
"Вытолкни гриф вверх-вперёд.",
"Верни."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph25",
"n": "Жим на блоках поочерёдно",
"en": "Alternating Cable Shoulder Press",
"g": "shoulders",
"s": "press",
"e": "cable",
"m": "compound",
"img": [
"fx/Alternating_Cable_Shoulder_Press_0.jpg",
"fx/Alternating_Cable_Shoulder_Press_1.jpg"
],
"from": null,
"c": "Руки жмут по очереди.",
"st": [
"Встань между нижними блоками, рукояти у плеч.",
"Выжми одну руку вверх.",
"Опусти и смени."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph30",
"n": "Сгибания в тренажёре стоя",
"en": "Standing Biceps Curl Machine",
"g": "biceps",
"s": "curl",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0253",
"c": "Стоишь, локти на подушке.",
"st": [
"Встань, локти на подушку.",
"Согни руки.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "ph31",
"n": "Подъём на нижнем блоке обратным хватом",
"en": "Reverse Cable Curl",
"g": "biceps",
"s": "curl",
"e": "cable",
"m": "isolation",
"img": [
"fx/Reverse_Cable_Curl_0.jpg",
"fx/Reverse_Cable_Curl_1.jpg"
],
"from": null,
"c": "Ладони вниз, работают предплечья и плечевая мышца.",
"st": [
"Возьми рукоять хватом сверху.",
"Согни руки.",
"Опусти."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph40",
"n": "Жим ногами в Смите лёжа",
"en": "Smith Machine Leg Press",
"g": "quads",
"s": "squat",
"e": "smith",
"m": "compound",
"img": [
"fx/Smith_Machine_Leg_Press_0.jpg",
"fx/Smith_Machine_Leg_Press_1.jpg"
],
"from": null,
"c": "Лёжа под грифом Смита, стопы на грифе.",
"st": [
"Ляг под гриф, стопы на нём.",
"Сними с упоров и опусти.",
"Выжми ногами."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph41",
"n": "Пистолет в Смите",
"en": "Smith Machine Pistol Squat",
"g": "quads",
"s": "squat",
"e": "smith",
"m": "compound",
"img": [
"fx/Smith_Machine_Pistol_Squat_0.jpg",
"fx/Smith_Machine_Pistol_Squat_1.jpg"
],
"from": null,
"c": "Гриф на плечах, приседаешь на одной ноге.",
"st": [
"Встань под гриф.",
"Присядь на одной ноге.",
"Встань."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph42",
"n": "Толкание саней",
"en": "Sled Push",
"g": "quads",
"s": "squat",
"e": "plate",
"m": "compound",
"img": [
"fx/Sled_Push_0.jpg",
"fx/Sled_Push_1.jpg"
],
"from": null,
"c": "Корпус наклонён, толкаешь сани короткими шагами.",
"st": [
"Возьмись за стойки саней.",
"Толкай вперёд, работая ногами.",
"Пройди дистанцию."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph43",
"n": "Сведение ноги на нижнем блоке стоя",
"en": "Cable Hip Adduction",
"g": "glutes",
"s": "adduct",
"e": "cable",
"m": "isolation",
"img": [
"fx/Cable_Hip_Adduction_0.jpg",
"fx/Cable_Hip_Adduction_1.jpg"
],
"from": null,
"c": "Манжета на голени, нога идёт внутрь.",
"st": [
"Встань боком к блоку, манжета на ближней ноге.",
"Сведи ногу внутрь.",
"Верни."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph44",
"n": "Калф-пресс в тренажёре",
"en": "Calf Press Machine",
"g": "calves",
"s": "seated",
"e": "machine",
"m": "isolation",
"img": [
"fx/Calf_Press_0.jpg",
"fx/Calf_Press_1.jpg"
],
"from": null,
"c": "Сидя, давишь платформу носками.",
"st": [
"Сядь, носки на краю платформы.",
"Выжми носками.",
"Опусти."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph45",
"n": "Подъём носков на себя в Смите",
"en": "Smith Reverse Calf Raise",
"g": "calves",
"s": "standing",
"e": "smith",
"m": "isolation",
"img": [
"fx/Smith_Machine_Reverse_Calf_Raises_0.jpg",
"fx/Smith_Machine_Reverse_Calf_Raises_1.jpg"
],
"from": null,
"c": "Передняя мышца голени.",
"st": [
"Встань под гриф пятками на подставке.",
"Подними носки к себе.",
"Опусти."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph50",
"n": "Обратные скручивания на блоке",
"en": "Cable Reverse Crunch",
"g": "abs",
"s": "main",
"e": "cable",
"m": "isolation",
"img": [
"fx/Cable_Reverse_Crunch_0.jpg",
"fx/Cable_Reverse_Crunch_1.jpg"
],
"from": null,
"c": "Манжеты на стопах, подтягиваешь колени.",
"st": [
"Ляг ногами к нижнему блоку, манжеты на стопах.",
"Подтяни колени к груди.",
"Верни."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph51",
"n": "Скручивания с канатом стоя",
"en": "Standing Rope Crunch",
"g": "abs",
"s": "main",
"e": "cable",
"m": "isolation",
"img": [
"fx/Standing_Rope_Crunch_0.jpg",
"fx/Standing_Rope_Crunch_1.jpg"
],
"from": null,
"c": "Стоя спиной к блоку, скручиваешься вниз.",
"st": [
"Встань спиной к верхнему блоку, канат у головы.",
"Скрутись вниз.",
"Выпрямись."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph52",
"n": "Русские скручивания на блоке",
"en": "Cable Russian Twist",
"g": "abs",
"s": "main",
"e": "cable",
"m": "isolation",
"img": [
"fx/Cable_Russian_Twists_0.jpg",
"fx/Cable_Russian_Twists_1.jpg"
],
"from": null,
"c": "Вращение корпуса сидя.",
"st": [
"Сядь боком к блоку, рукоять в руках.",
"Поверни корпус от блока.",
"Верни."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph53",
"n": "Повороты с грифом в лендмайне",
"en": "Landmine 180",
"g": "abs",
"s": "main",
"e": "barbell",
"m": "isolation",
"img": [
"fx/Landmine_180s_0.jpg",
"fx/Landmine_180s_1.jpg"
],
"from": null,
"c": "Конец грифа ходит по дуге от бедра к бедру.",
"st": [
"Держи конец грифа на вытянутых руках.",
"Опусти его к одному бедру.",
"Перенеси к другому."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph54",
"n": "Становая тяга на нижнем блоке",
"en": "Cable Deadlift",
"g": "lowback",
"s": "main",
"e": "cable",
"m": "compound",
"img": [
"fx/Cable_Deadlifts_0.jpg",
"fx/Cable_Deadlifts_1.jpg"
],
"from": null,
"c": "Рукоять от нижнего блока между ног.",
"st": [
"Встань над нижним блоком.",
"Возьми рукоять, спина прямая.",
"Выпрямись.",
"Опусти."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph55",
"n": "Удержание блинов пальцами",
"en": "Plate Pinch",
"g": "forearms",
"s": "main",
"e": "plate",
"m": "isolation",
"img": [
"fx/Plate_Pinch_0.jpg",
"fx/Plate_Pinch_1.jpg"
],
"from": null,
"c": "Зажми два блина гладкой стороной наружу.",
"st": [
"Сожми блины пальцами.",
"Держи 20-40 с."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "ph56",
"n": "Подтягивания лопатками",
"en": "Scapular Pull-Up",
"g": "traps",
"s": "main",
"e": "body",
"m": "isolation",
"img": [
"fx/Scapular_Pull-Up_0.jpg",
"fx/Scapular_Pull-Up_1.jpg"
],
"from": null,
"c": "Руки прямые, двигаются только лопатки.",
"st": [
"Повисни на перекладине.",
"Сведи и опусти лопатки, поднимая тело.",
"Вернись."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "mc01",
"n": "Жим на плечи в рычажном тренажёре вверх-вперёд (Хаммер Incline Shoulder)",
"en": "Iso-Lateral Incline Shoulder Press",
"g": "shoulders",
"s": "press",
"e": "machine",
"m": "compound",
"img": null,
"from": "0003",
"c": "Рукояти идут вверх и чуть вперёд, каждая рука отдельно.",
"st": [
"Сядь, рукояти у плеч.",
"Выжми вверх-вперёд.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc02",
"n": "Жим на плечи в блочном тренажёре с раздельными рукоятками",
"en": "Selectorized Iso Shoulder Press",
"g": "shoulders",
"s": "press",
"e": "machine",
"m": "compound",
"img": null,
"from": "0003",
"c": "Блочный тренажёр, руки работают отдельно.",
"st": [
"Выставь вес, сядь.",
"Выжми рукояти вверх.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc03",
"n": "Махи в стороны в рычажном тренажёре сидя",
"en": "Plate Loaded Lateral Raise Machine",
"g": "shoulders",
"s": "lateral",
"e": "machine",
"m": "isolation",
"img": null,
"from": "n031",
"c": "Рычаги с блинами, подушки у локтей.",
"st": [
"Сядь, локти под подушками.",
"Подними локти в стороны.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc04",
"n": "Тяга к подбородку в тренажёре",
"en": "Upright Row Machine",
"g": "shoulders",
"s": "upright",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0014",
"c": "Рукояти идут вверх вдоль корпуса.",
"st": [
"Встань к тренажёру, возьмись за рукояти.",
"Тяни вверх, локти выше кистей.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc05",
"n": "Разведение на заднюю дельту в рычажном тренажёре",
"en": "Plate Loaded Reverse Fly",
"g": "shoulders",
"s": "rear",
"e": "machine",
"m": "isolation",
"img": null,
"from": "n034",
"c": "Грудь на упоре, руки почти прямые.",
"st": [
"Сядь, грудь на упор.",
"Разведи руки назад.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc06",
"n": "Жим на плечи в Смите стоя",
"en": "Standing Smith Shoulder Press",
"g": "shoulders",
"s": "press",
"e": "smith",
"m": "compound",
"img": null,
"from": "n038",
"c": "Гриф у верха груди, корпус прямой.",
"st": [
"Встань под гриф.",
"Выжми вверх.",
"Опусти к груди."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc10",
"n": "Сгибания в рычажном тренажёре Скотта",
"en": "Plate Loaded Preacher Curl Machine",
"g": "biceps",
"s": "preacher",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0236",
"c": "Руки на подушке, рычаг с блинами.",
"st": [
"Сядь, руки на подушку.",
"Согни руки.",
"Опусти медленно."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc11",
"n": "Сгибания в тренажёре с независимыми рычагами",
"en": "Unilateral Biceps Curl Machine",
"g": "biceps",
"s": "curl",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0253",
"c": "Каждая рука работает отдельно.",
"st": [
"Сядь, локти на подушку.",
"Согни руки.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc12",
"n": "Сгибания на тренажёре Скотта стоя",
"en": "Standing Preacher Curl Machine",
"g": "biceps",
"s": "preacher",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0236",
"c": "Стоишь, плечи лежат на подушке.",
"st": [
"Встань, руки на подушку.",
"Согни руки.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc13",
"n": "Молотки в тренажёре",
"en": "Hammer Curl Machine",
"g": "biceps",
"s": "hammer",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0253",
"c": "Параллельные рукояти, хват молот.",
"st": [
"Сядь, локти на подушку.",
"Согни руки хватом молот.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc20",
"n": "Разгибания в рычажном тренажёре сидя на трицепс",
"en": "Plate Loaded Triceps Extension",
"g": "triceps",
"s": "pushdown",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0210",
"c": "Локти на подушке, рычаг с блинами.",
"st": [
"Сядь, локти на подушку.",
"Разогни руки.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc21",
"n": "Жим вниз на трицепс в тренажёре сидя",
"en": "Seated Triceps Press Machine",
"g": "triceps",
"s": "dip",
"e": "machine",
"m": "compound",
"img": null,
"from": "0171",
"c": "Рукояти по бокам, спина на спинке.",
"st": [
"Сядь, возьмись за рукояти.",
"Выжми вниз до прямых рук.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc22",
"n": "Отжимания в рычажном тренажёре на трицепс (Хаммер Dip)",
"en": "Plate Loaded Dip Machine",
"g": "triceps",
"s": "dip",
"e": "machine",
"m": "compound",
"img": null,
"from": "0171",
"c": "Рычаги с блинами, корпус вертикально.",
"st": [
"Сядь, возьмись за рукояти.",
"Выжми вниз.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc23",
"n": "Разгибание одной рукой в тренажёре",
"en": "Single Arm Triceps Extension Machine",
"g": "triceps",
"s": "pushdown",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0210",
"c": "Одна рука, локоть на подушке.",
"st": [
"Сядь, локоть на подушку.",
"Разогни руку.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc24",
"n": "Французский жим в тренажёре лёжа",
"en": "Lying Triceps Extension Machine",
"g": "triceps",
"s": "lying",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0183",
"c": "Лёжа, рукоять за головой.",
"st": [
"Ляг, возьмись за рукоять.",
"Разогни руки вверх.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc30",
"n": "Скандинавские сгибания на скамье-тренажёре",
"en": "Nordic Hamstring Curl Bench",
"g": "hams",
"s": "curl",
"e": "machine",
"m": "isolation",
"img": null,
"from": "n077",
"c": "Пятки зафиксированы, опускаешься вперёд медленно.",
"st": [
"Встань коленями на подушку, пятки под валик.",
"Медленно опустись вперёд.",
"Вернись."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc31",
"n": "Сгибание ноги стоя в рычажном тренажёре",
"en": "Plate Loaded Standing Leg Curl",
"g": "hams",
"s": "curl",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0120",
"c": "Одна нога, рычаг с блинами.",
"st": [
"Встань, валик за голенью.",
"Согни ногу.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc32",
"n": "Сгибание ног лёжа под углом в тренажёре",
"en": "Angled Lying Leg Curl",
"g": "hams",
"s": "curl",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0117",
"c": "Скамья с изгибом, таз выше.",
"st": [
"Ляг, валик над пятками.",
"Согни ноги.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc33",
"n": "Гиперэкстензия 45° с акцентом на бицепс бедра",
"en": "Hamstring Focused 45° Back Extension",
"g": "hams",
"s": "hinge",
"e": "machine",
"m": "isolation",
"img": [
"fx/Hyperextensions_Back_Extensions_0.jpg",
"fx/Hyperextensions_Back_Extensions_1.jpg"
],
"from": null,
"c": "Спина прямая, движение от таза.",
"st": [
"Ляг в тренажёр 45°.",
"Опустись, отводя таз.",
"Поднимись, спина прямая."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "mc40",
"n": "Хип-траст в рычажном тренажёре (Glute Drive)",
"en": "Glute Drive Machine",
"g": "glutes",
"s": "bridge",
"e": "machine",
"m": "compound",
"img": null,
"from": "n082",
"c": "Сидя, ремень или рычаг на тазу.",
"st": [
"Сядь, рычаг на тазу.",
"Подними таз вверх.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc41",
"n": "Отведение ноги назад в рычажном тренажёре стоя",
"en": "Plate Loaded Glute Kickback",
"g": "glutes",
"s": "bridge",
"e": "machine",
"m": "isolation",
"img": null,
"from": "n085",
"c": "Грудь на упоре, стопа на платформе рычага.",
"st": [
"Встань грудью на упор.",
"Толкни платформу ногой назад.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc42",
"n": "Хип-траст в тренажёре с поясом",
"en": "Hip Thrust Machine with Belt",
"g": "glutes",
"s": "bridge",
"e": "machine",
"m": "compound",
"img": null,
"from": "n082",
"c": "Пояс через таз, вес на штифте или блинах.",
"st": [
"Упрись спиной в подушку, пояс на тазу.",
"Подними таз.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc50",
"n": "Подъём на носки сидя в рычажном тренажёре",
"en": "Plate Loaded Seated Calf Raise",
"g": "calves",
"s": "seated",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0279",
"c": "Подушка на коленях, рычаг с блинами.",
"st": [
"Сядь, подушка на коленях.",
"Поднимись на носки.",
"Опустись."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc51",
"n": "Подъём на носки стоя в рычажном тренажёре",
"en": "Plate Loaded Standing Calf Raise",
"g": "calves",
"s": "standing",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0282",
"c": "Рычаг на плечах.",
"st": [
"Встань под рычаг носками на платформу.",
"Поднимись на носки.",
"Опустись."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc52",
"n": "Подъём носков в тренажёре для голени",
"en": "Tibialis Machine",
"g": "calves",
"s": "standing",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0270",
"c": "Передняя мышца голени.",
"st": [
"Сядь, стопы под валик.",
"Подними носки к себе.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc60",
"n": "Скручивания в рычажном тренажёре",
"en": "Plate Loaded Ab Crunch",
"g": "abs",
"s": "main",
"e": "machine",
"m": "isolation",
"img": null,
"from": "n095",
"c": "Рычаг с блинами, скручиваешься вниз.",
"st": [
"Сядь, возьмись за рукояти.",
"Скрутись вниз.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc61",
"n": "Тренажёр «Ab Coaster»",
"en": "Ab Coaster",
"g": "abs",
"s": "main",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0287",
"c": "Колени на каретке, тянешь их вверх по дуге.",
"st": [
"Встань коленями на каретку.",
"Подтяни колени вверх.",
"Опусти."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc70",
"n": "Разгибание спины в рычажном тренажёре",
"en": "Plate Loaded Back Extension",
"g": "lowback",
"s": "main",
"e": "machine",
"m": "isolation",
"img": null,
"from": "n106",
"c": "Сидя, рычаг за спиной.",
"st": [
"Сядь, спина на подушке.",
"Разогни спину.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
},
{
"id": "mc80",
"n": "Шраги в рычажном тренажёре (Хаммер)",
"en": "Leverage Shrug",
"g": "traps",
"s": "main",
"e": "machine",
"m": "isolation",
"img": [
"fx/Leverage_Shrug_0.jpg",
"fx/Leverage_Shrug_1.jpg"
],
"from": null,
"c": "Рычаги с блинами, руки вдоль тела.",
"st": [
"Встань между рукоятями.",
"Подними плечи вверх.",
"Опусти."
],
"sim": false,
"ru": true,
"gen": true
},
{
"id": "mc90",
"n": "Сгибание запястий в тренажёре",
"en": "Wrist Curl Machine",
"g": "forearms",
"s": "main",
"e": "machine",
"m": "isolation",
"img": null,
"from": "0241",
"c": "Предплечья на подушке.",
"st": [
"Сядь, предплечья на подушку.",
"Согни запястья.",
"Верни."
],
"sim": true,
"ru": true,
"gen": true
}
];
const SIMPHOTO = {"mc01": ["fx/Leverage_Shoulder_Press_0.jpg", "fx/Leverage_Shoulder_Press_1.jpg"], "mc02": ["fx/Machine_Shoulder_Military_Press_0.jpg", "fx/Machine_Shoulder_Military_Press_1.jpg"], "mc05": ["fx/Reverse_Machine_Flyes_0.jpg", "fx/Reverse_Machine_Flyes_1.jpg"], "mc04": ["fx/Smith_Machine_Upright_Row_0.jpg", "fx/Smith_Machine_Upright_Row_1.jpg"], "mc10": ["fx/Machine_Preacher_Curls_0.jpg", "fx/Machine_Preacher_Curls_1.jpg"], "mc11": ["fx/Machine_Bicep_Curl_0.jpg", "fx/Machine_Bicep_Curl_1.jpg"], "mc12": ["fx/Machine_Preacher_Curls_0.jpg", "fx/Machine_Preacher_Curls_1.jpg"], "mc13": ["fx/Machine_Bicep_Curl_0.jpg", "fx/Machine_Bicep_Curl_1.jpg"], "mc20": ["fx/Machine_Triceps_Extension_0.jpg", "fx/Machine_Triceps_Extension_1.jpg"], "mc21": ["fx/Dip_Machine_0.jpg", "fx/Dip_Machine_1.jpg"], "mc22": ["fx/Dip_Machine_0.jpg", "fx/Dip_Machine_1.jpg"], "mc23": ["fx/Machine_Triceps_Extension_0.jpg", "fx/Machine_Triceps_Extension_1.jpg"], "mc30": ["fx/Natural_Glute_Ham_Raise_0.jpg", "fx/Natural_Glute_Ham_Raise_1.jpg"], "mc31": ["fx/Standing_Leg_Curl_0.jpg", "fx/Standing_Leg_Curl_1.jpg"], "mc32": ["fx/Lying_Leg_Curls_0.jpg", "fx/Lying_Leg_Curls_1.jpg"], "mc40": ["fx/Barbell_Hip_Thrust_0.jpg", "fx/Barbell_Hip_Thrust_1.jpg"], "mc41": ["fx/Glute_Kickback_0.jpg", "fx/Glute_Kickback_1.jpg"], "mc42": ["fx/Barbell_Hip_Thrust_0.jpg", "fx/Barbell_Hip_Thrust_1.jpg"], "mc50": ["fx/Seated_Calf_Raise_0.jpg", "fx/Seated_Calf_Raise_1.jpg"], "mc51": ["fx/Standing_Calf_Raises_0.jpg", "fx/Standing_Calf_Raises_1.jpg"], "mc60": ["fx/Ab_Crunch_Machine_0.jpg", "fx/Ab_Crunch_Machine_1.jpg"], "mc70": ["fx/Hyperextensions_Back_Extensions_0.jpg", "fx/Hyperextensions_Back_Extensions_1.jpg"], "mc06": ["fx/Smith_Machine_Overhead_Shoulder_Press_0.jpg", "fx/Smith_Machine_Overhead_Shoulder_Press_1.jpg"], "bk20": ["fx/Leverage_Iso_Row_0.jpg", "fx/Leverage_Iso_Row_1.jpg"], "bk21": ["fx/Leverage_Iso_Row_0.jpg", "fx/Leverage_Iso_Row_1.jpg"], "n013": ["fx/Leverage_Iso_Row_0.jpg", "fx/Leverage_Iso_Row_1.jpg"], "bk24": ["fx/Leverage_Iso_Row_0.jpg", "fx/Leverage_Iso_Row_1.jpg"], "bk22": ["fx/Lying_T-Bar_Row_0.jpg", "fx/Lying_T-Bar_Row_1.jpg"], "bk01": ["fx/Leverage_High_Row_0.jpg", "fx/Leverage_High_Row_1.jpg"], "ph03": ["fx/Leverage_High_Row_0.jpg", "fx/Leverage_High_Row_1.jpg"], "n002": ["fx/Leverage_High_Row_0.jpg", "fx/Leverage_High_Row_1.jpg"], "bk10": ["fx/Leverage_High_Row_0.jpg", "fx/Leverage_High_Row_1.jpg"], "bk03": ["fx/Full_Range-Of-Motion_Lat_Pulldown_0.jpg", "fx/Full_Range-Of-Motion_Lat_Pulldown_1.jpg"], "bk23": ["fx/Seated_Cable_Rows_0.jpg", "fx/Seated_Cable_Rows_1.jpg"], "bk37": ["fx/T-Bar_Row_with_Handle_0.jpg", "fx/T-Bar_Row_with_Handle_1.jpg"], "0029": ["fx/T-Bar_Row_with_Handle_0.jpg", "fx/T-Bar_Row_with_Handle_1.jpg"], "ch02": ["fx/Leverage_Chest_Press_0.jpg", "fx/Leverage_Chest_Press_1.jpg"], "ch03": ["fx/Leverage_Chest_Press_0.jpg", "fx/Leverage_Chest_Press_1.jpg"], "ph10": ["fx/Leverage_Chest_Press_0.jpg", "fx/Leverage_Chest_Press_1.jpg"], "ch30": ["fx/Butterfly_0.jpg", "fx/Butterfly_1.jpg"], "ph11": ["fx/Butterfly_0.jpg", "fx/Butterfly_1.jpg"], "sh08": ["fx/Machine_Shoulder_Military_Press_0.jpg", "fx/Machine_Shoulder_Military_Press_1.jpg"], "sh44": ["fx/Reverse_Machine_Flyes_0.jpg", "fx/Reverse_Machine_Flyes_1.jpg"], "qd01": ["fx/Hack_Squat_0.jpg", "fx/Hack_Squat_1.jpg"], "qd02": ["fx/Hack_Squat_0.jpg", "fx/Hack_Squat_1.jpg"], "qd03": ["fx/Hack_Squat_0.jpg", "fx/Hack_Squat_1.jpg"], "qd04": ["fx/Leg_Press_0.jpg", "fx/Leg_Press_1.jpg"], "qd05": ["fx/Leg_Press_0.jpg", "fx/Leg_Press_1.jpg"], "qd06": ["fx/Leg_Press_0.jpg", "fx/Leg_Press_1.jpg"], "hm01": ["fx/Lying_Leg_Curls_0.jpg", "fx/Lying_Leg_Curls_1.jpg"], "hm06": ["fx/Seated_Leg_Curl_0.jpg", "fx/Seated_Leg_Curl_1.jpg"], "hm02": ["fx/Standing_Leg_Curl_0.jpg", "fx/Standing_Leg_Curl_1.jpg"], "n074": ["fx/Lying_Leg_Curls_0.jpg", "fx/Lying_Leg_Curls_1.jpg"], "ph30": ["fx/Machine_Bicep_Curl_0.jpg", "fx/Machine_Bicep_Curl_1.jpg"], "gl05": ["fx/Thigh_Abductor_0.jpg", "fx/Thigh_Abductor_1.jpg"], "gl08": ["fx/Thigh_Adductor_0.jpg", "fx/Thigh_Adductor_1.jpg"], "n091": ["fx/Donkey_Calf_Raises_0.jpg", "fx/Donkey_Calf_Raises_1.jpg"]};
// варианты, которые теперь стали отдельными тренажёрами
const DROPVAR = {'n031':['рычажный (Хаммер)'],'0236':['рычажный (Хаммер)'],'0210':['рычажный (Хаммер)'],'0171':['рычажный (Хаммер)'],'n082':['рычажный (Хаммер)'],'0279':['рычажный (Хаммер)'],'n045':['рычажный (Хаммер)']};
for (const [id, vs] of Object.entries(DROPVAR)){ const e = BY[id]; if (e && e.vars){ e.vars = e.vars.filter(v => !vs.includes(v)); if (!e.vars.length) delete e.vars; } }
for (const a of ADD){ if (BY[a.id]) continue; const src = a.from && BY[a.from]; const x = Object.assign({}, a); delete x.from;
  if (!x.img) x.img = src ? src.img : ['0001-relaxation.svg','0001-tension.svg']; else x.photo = true; DB.push(x); BY[x.id] = x; }
for (const [id, img] of Object.entries(SIMPHOTO)){ const e = BY[id]; if (!e || e.photo || !e.sim) continue; e.img = img; e.sim = true; e.photo = true; }
})();
