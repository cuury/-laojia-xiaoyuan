# 家里人讲的故事

把录音文件放在这个文件夹，然后在 `stories.json` 里加一条：

```json
[
  { "file": "stories/厨房-妈妈-烤红薯.m4a", "place": "kitchen", "who": "妈妈", "title": "冬天烧锅烤红薯", "text": "一句话说明（可不写）" },
  { "file": "stories/柿子蛇-小丸子.m4a", "scene": "snake", "place": "yard", "who": "小丸子", "kid": true, "cues": [12, 25, 41, 60] }
]
```

- place：all 整个院子、main 主屋、kitchen 厨房、yard 院坝、pool 压水井、garden 菜园、persimmon 柿子树、cowshed 牛棚、pigpen 猪圈、gate 大门、cellar 地窖、road 门口马路、uncle 大伯家、mill 打麦场。
- scene（看着画面讲的故事）：snake 柿子蛇、potato 洗红薯烤红薯、grain 拖拉机拉粮食、newyear 过年、candy 爸爸买糖、dung 鞭炮炸牛粪、mill 打麦场。
- cues：每次翻页是在第几秒。录音文件名里「翻页」后面的数字就是它，用 _ 隔开。
- kid：true 表示孩子讲的，字幕里把哥哥、妹妹、爸爸、妈妈换成爸爸、姑姑、爷爷、奶奶。
