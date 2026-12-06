import { MessageFlags } from "discord.js";
import { getAboutData } from "../utils/github.js";
import { buildAbout } from "../components/about/renderComponents.js";

export default {
  name: "about",
  description: "About this bot",

  async execute(interaction) {
    await interaction.deferReply();
    const data = await getAboutData();
    await interaction.editReply(buildAbout(data));
  }
};
