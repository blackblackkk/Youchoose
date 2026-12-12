"""Rebuild dist/cities.txt.gz with Python 3 and geonamescache==3.0.2.
Derived from GeoNames (CC BY 4.0). See README.md for attribution.
"""
import gzip
import re
import unicodedata
from pathlib import Path
import geonamescache

# Prefer contemporary local spellings over historical names and exonyms.
names = {}
for row in """
RU Москва Санкт-Петербург Новосибирск Екатеринбург Нижний_Новгород Казань Челябинск Омск Самара Ростов-на-Дону Уфа Красноярск Воронеж Волгоград Пермь Краснодар Сочи Красногорск Балашиха Мытищи Королёв Химки Владивосток Благовещенск Якутск Тюмень Иркутск Калининград Ярославль Саратов Тольятти Ижевск Махачкала Барнаул Ульяновск Хабаровск Томск Новокузнецк Кемерово Рязань Астрахань Пенза Липецк Киров Тула Чебоксары Калининград Курск Ставрополь Тверь Сургут Набережные_Челны Петропавловск-Камчатский Орехово-Зуево Елец Щёлково Раменское Киселёвск Каменск-Шахтинский Петергоф Елабуга Будённовск Солнечногорск Тимашёвск Кронштадт Мирный Азнакаево Юбилейный Ростов Лазаревское Еманжелинск Киреевск Нарьян-Мар Карачаевск
KZ Алматы Астана Шымкент Актобе Караганда Тараз Кызылорда Уральск Павлодар Усть-Каменогорск Семей Атырау Туркестан Костанай Петропавловск Актау
BY Минск Гомель Гродно Витебск Могилёв Брест Бобруйск Барановичи Борисов Пинск Мозырь Лида Орша Солигорск Новополоцк
UA Киев Одесса Днепр Харьков Львов Запорожье Николаев Кривой_Рог Винница Полтава Ужгород Севастополь Симферополь Ялта
UZ Ташкент Андижан Наманган Самарканд Нукус Фергана Бухара
TJ Душанбе Худжанд
KG Бишкек Ош
AZ Баку
MD Кишинёв
AM Ереван Гюмри
GE Батуми Тбилиси Кутаиси
EE Таллин Нарва Тарту
LV Рига Юрмала
LT Вильнюс Каунас
RS Белград Нови-Сад
PL Варшава Краков Вроцлав Познань
AE Дубай Абу-Даби Шарджа Аджман Рас-эль-Хайма Фуджейра
TR Стамбул Анкара Анталья Измир Бурса Кемер Бодрум Аланья
TH Бангкок Паттайя Пхукет
CN Пекин Шанхай Гуанчжоу Шэньчжэнь Чэнду Чунцин Тяньцзинь Нанкин Ухань Сиань Ханчжоу Сучжоу Харбин Санья
HK Гонконг
VN Хошимин Ханой Нячанг Дананг
KR Сеул Пусан
JP Токио Осака Киото
ID Джакарта Денпасар
MY Куала-Лумпур
IN Мумбаи Дели Калькутта Бангалор Ченнаи
SG Сингапур
US Нью-Йорк Лос-Анджелес Майами Вашингтон Чикаго Бостон Лас-Вегас Сан-Франциско Сан-Диего Филадельфия
CA Торонто Ванкувер Монреаль
BR Рио-де-Жанейро Сан-Паулу
MX Мехико
AR Буэнос-Айрес
GB Лондон Манчестер Ливерпуль Бирмингем Эдинбург
FR Париж Ницца Марсель Лион Канны
IT Рим Милан Неаполь Генуя Флоренция Турин Венеция
DE Берлин Гамбург Мюнхен Кёльн Франкфурт-на-Майне Дюссельдорф
AT Вена
CH Цюрих Женева
ES Мадрид Барселона Валенсия Малага Марбелья
PT Лиссабон Порту
NL Амстердам
CZ Прага
CY Лимасол Никосия Ларнака
HU Будапешт
EG Каир Хургада Шарм-эш-Шейх
IL Тель-Авив Иерусалим
AU Сидней Мельбурн
""".strip().splitlines():
    country, *words = row.split()
    names[country] = [v.replace('_',' ') for v in words]

special = {
 'RU': {'Saint Petersburg':'Санкт-Петербург','Nizhniy Novgorod':'Нижний Новгород','Rostov-on-Don':'Ростов-на-Дону'},
 'AE': {'Dubai':'Дубай','Sharjah':'Шарджа','Abu Dhabi':'Абу-Даби','Al Ain City':'Эль-Айн'},
 'EE': {'Tallinn':'Таллин'}, 'KZ':{'Almaty':'Алматы','Astana':'Астана'},
 'US': {'New York City':'Нью-Йорк'}, 'TR':{'Istanbul':'Стамбул','Antalya':'Анталья','Alanya':'Аланья'},
 'TH': {'Phuket':'Пхукет','Pattaya':'Паттайя'},'UA': {'Kyiv':'Киев','Dnipro':'Днепр'},
 'BY':{"Homyel'":'Гомель','Mahilyow':'Могилёв','Hrodna':'Гродно'},
 'CN':{'Shenzhen':'Шэньчжэнь','Beijing':'Пекин','Guangzhou':'Гуанчжоу'},
 'SG':{'Singapore':'Сингапур'},'RS':{'Belgrade':'Белград'}
}
table = str.maketrans(dict(zip('абвгдеёжзийклмнопрстуфхцчшщъыьэюя', 'a b v g d e e zh z i y k l m n o p r s t u f kh ts ch sh shch _ y _ e yu ya'.split())))
def key(t):
    return re.sub('[^a-z]','',unicodedata.normalize('NFKD',t.lower().translate(table)))
def russian(c, country):
    en=c['name']
    if en in special.get(country,{}):
        return special[country][en]
    choices=[n for n in c['alternatenames'] if re.fullmatch('[А-ЯЁ][а-яА-ЯёЁ -]{0,59}',n) and not n.endswith((' ош',' хот',' шаары'))]
    if not choices: return ''
    for name in names.get(country,[]):
        if name in choices:return name
    # GeoNamesCache stores aliases without language tags. Use Latin if ambiguous.
    if len(choices)==1:return choices[0]
    for name in choices:
        if key(name)==key(en):return name
    return ''
db=geonamescache.GeonamesCache(min_city_population=1000)
seen=set()
lines=[]
for city in sorted(db.get_cities().values(),key=lambda c:-c['population']):
    cc=city['countrycode']
    if city['population']<15000 and cc not in 'RU UA BY KZ GE RS AE TR AM MD KG UZ TJ EE LV LT AZ CY TH ME'.split() and cc in seen:continue
    en=city['name']
    if not cc or len(en)>60 or '\t' in en:continue
    ru=russian(city,cc)
    lines.append(cc+'\t'+en+('\t'+ru if ru else ''))
    seen.add(cc)
dst=Path(__file__).resolve().parents[1]/'dist'/'cities.txt.gz'
dst.write_bytes(gzip.compress(('\n'.join(lines)).encode(),compresslevel=9,mtime=0))
print(len(lines),len(seen),dst.stat().st_size)
