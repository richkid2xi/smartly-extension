# Smart.ly User Guide

Welcome to the **Smart.ly User Guide**! This guide will walk you through everything you need to know about installing, using, and troubleshooting the Smart.ly Chrome Extension.

---

## 📖 Introduction

**What is Smart.ly?**
Smart.ly is a browser extension created specifically for students at the Ghana Communication Technology University (GCTU). 

**What problem does it solve?**
At the end of every semester, students are required to fill out long evaluation forms for every lecturer. This repetitive process involves clicking dozens of radio buttons. Smart.ly takes the pain out of this process by securely scanning the evaluation form and automatically selecting your preferred ratings (like "Excellent" or "Good") with a single click.

**How does it keep you in control?**
Smart.ly only clicks the radio buttons on the form. It **never** clicks the final "Submit" button for you. This means you always get a chance to review the filled answers before they are sent to the university.

---

## 📦 Installation

Currently, Smart.ly is installed directly from its source files as an "Unpacked Extension". Here is how to install it in Google Chrome or Microsoft Edge.

### Loading the Extension in Chrome

1. **Download the Extension:** Download the `Smartly-v1.0.0.zip` file to your computer.
2. **Extract the ZIP file:** Right-click the downloaded ZIP file and select **Extract All...**. Extract it to a folder you can easily find (like your Documents folder).
3. **Open Chrome Extensions:** In Google Chrome, type `chrome://extensions/` into the URL address bar and press Enter.
4. **Enable Developer Mode:** In the top right corner of the Extensions page, you will see a switch for **Developer mode**. Turn it on.
5. **Load Unpacked:** In the top left corner, click the button that says **Load unpacked**.
6. **Select the Folder:** A file browser will open. Navigate to the folder where you extracted Smart.ly and select it.
7. **Pin the Extension:** Once loaded, click the **Puzzle piece icon** in the top right of your Chrome toolbar. Find Smart.ly in the list and click the **Pin icon** so it's always visible.

---

## 🛠️ Using Smart.ly

### Step 1: Open the GCTU Portal
Log into your GCTU student portal and navigate to the **Course Evaluation** page where all your courses are listed.

### Step 2: Open the Smart.ly Dashboard
Click the Smart.ly icon in your Chrome toolbar (it looks like a graduation cap or smiley face). The Smart.ly dashboard will open.

### Step 3: Choose Your Ratings
In the dashboard, you will see a list of all your courses and lecturers. 
- Next to each lecturer, there is a dropdown menu. 
- Click the dropdown to select the overall performance tier you want to give that lecturer (e.g., "Excellent", "Good", "Average").

### Step 4: Automate the Form!
- Click the blue "Play" button next to a course. 
- Smart.ly will automatically take you to that lecturer's evaluation form and instantly fill in the bubbles based on the tier you selected.
- A shower of confetti and a happy sound effect will let you know the job is done!

### Step 5: Review and Submit
- Review the form to make sure everything looks right.
- Scroll to the bottom and click the **Submit** button on the portal page.
- Repeat the process for your remaining lecturers!

---

## 🤖 The Floating Assistant

When you are on the GCTU portal, you will notice a small, floating Smart.ly widget in the bottom right corner of your screen. This widget helps you understand what the extension is doing.

### 😊 Happy State
If you are on an active evaluation form, the assistant will show a happy smiley face. This means Smart.ly is active, reading the form, and ready to automate it!

### 😔 Sad State
If you are on any other page on the portal (like your transcript or home page), the assistant will show a sad face. This means Smart.ly is asleep, because there are no evaluation forms on the page to fill out.

---

## 🔒 Permissions and Privacy

Your privacy is the most important part of Smart.ly.

- **No Data Collection:** Smart.ly does not track you, collect your data, or send any information to external servers. 
- **100% Local:** Everything happens directly on your computer.
- **Why it needs permissions:** When you install Smart.ly, Chrome will say it needs permission to "read and change your data on `gctusip.gctu.edu.gh`". This is strictly required so Smart.ly can see the evaluation form and click the radio buttons for you. It cannot read or change data on any other websites.

---

## ❓ FAQ & Troubleshooting

### **I opened the Smart.ly popup, but it says "Lost, are we?"**
Smart.ly only works when you are on the GCTU Course Evaluation page. If you are on Google, YouTube, or the portal homepage, it will show this error. Click the button in the popup to navigate to the correct page.

### **I opened the popup, but it says "Content script disconnected".**
This usually happens if you just updated the extension or if the portal page was left open for a very long time. Simply refresh your GCTU portal tab (`F5`) and try again.

### **I don't hear the sound effect when the form is filled.**
Some browsers block audio from playing automatically. If you don't hear a sound, make sure your computer volume is up and that you have clicked somewhere on the page before using the extension.

---

## 🔄 Updating and Uninstalling

### Updating
If a new version of Smart.ly is released:
1. Download the new ZIP file and extract it.
2. Go to `chrome://extensions/`.
3. Find Smart.ly and click the **Remove** button.
4. Click **Load unpacked** and select the newly extracted folder.

### Uninstalling
If you no longer need Smart.ly:
1. Right-click the Smart.ly icon in your Chrome toolbar.
2. Select **Remove from Chrome...**

---

## 💬 Support

If you encounter a bug, an evaluation form that doesn't fill correctly, or just have a suggestion, please open an issue on the [Smart.ly GitHub Page](https://github.com/your-username/smartly/issues). Include a screenshot of the problem if possible!
