import inquirer from "inquirer";

export interface NewProjectAnswers {
  name: string;
  author: string;
  description: string;
  genre: string;
  targetWords: number;
  targetVolumes: number;
}

const GENRE_CHOICES = [
  { name: "玄幻", value: "玄幻" },
  { name: "仙侠", value: "仙侠" },
  { name: "都市", value: "都市" },
  { name: "科幻", value: "科幻" },
  { name: "悬疑", value: "悬疑" },
  { name: "言情", value: "言情" },
  { name: "历史", value: "历史" },
  { name: "武侠", value: "武侠" },
  { name: "奇幻", value: "奇幻" },
  { name: "末世", value: "末世" },
  { name: "游戏", value: "游戏" },
  { name: "军事", value: "军事" },
  { name: "灵异", value: "灵异" },
  { name: "其他", value: "其他" },
];

export async function promptNewProject(): Promise<NewProjectAnswers> {
  console.log();
  console.log("=== 创建新的 Fictia 项目 ===");
  console.log();

  const answers = await inquirer.prompt([
    {
      type: "input",
      name: "name",
      message: "项目名称:",
      validate: (input: string) =>
        input.trim().length > 0 ? true : "请输入项目名称",
    },
    {
      type: "input",
      name: "author",
      message: "作者名称 (可选):",
      default: "",
    },
    {
      type: "input",
      name: "description",
      message: "小说简介/核心创意 (可选，直接输入):",
      default: "",
    },
    {
      type: "list",
      name: "genre",
      message: "选择题材类型:",
      choices: GENRE_CHOICES,
    },
    {
      type: "list",
      name: "targetVolumes",
      message: "目标卷数:",
      choices: [
        { name: "单本", value: 1 },
        { name: "系列 (2-5卷)", value: 3 },
        { name: "长篇系列 (5+卷)", value: 5 },
      ],
    },
    {
      type: "list",
      name: "targetWords",
      message: "目标总字数:",
      choices: [
        { name: "短篇 (5万字)", value: 50000 },
        { name: "中篇 (15万字)", value: 150000 },
        { name: "长篇 (30万字)", value: 300000 },
        { name: "超长篇 (50万字)", value: 500000 },
        { name: "百万字 (100万字)", value: 1000000 },
      ],
    },
  ]);

  return answers;
}
