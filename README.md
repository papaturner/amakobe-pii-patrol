# Amakobe PII Patrol

![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black) ![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) ![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square) ![Python](https://img.shields.io/badge/Python-3776AB?style=flat-square&logo=python&logoColor=white)

A browser game that teaches people how to clean a customer spreadsheet without leaking anyone's personal info.

### [Play it here](https://papaturner.github.io/amakobe-pii-patrol/)

![Home screen](docs/home.png)

## What it does

You play a data analyst whose manager needs a report on card types, age ranges and zip codes. The file is packed with fake personal information and your job is to deliver the report without leaking any of it.

| Mode | What it is |
|---|---|
| Story | The full shift with eight rounds and a boss |
| Academy | Eight lessons with hints on and no clock |
| Practice | One minigame, scored |
| Daily Case | The same case for everyone that day |
| Overtime | Endless levels with shorter clocks |

It also has three difficulty levels, badges and a leaderboard saved in your own browser.

## How the data cleaning works

1. Give every customer a plain User ID
2. Keep the card type
3. Turn the address into a zip code only
4. Turn the date of birth into an age range and flag impossible birthdays
5. Never copy the name, SSN, card number, expire date or phone
6. Run a regex scan on the result to catch anything shaped like PII

The cleaning was done in Python with pandas. The website only uses the totals and safe rows exported after cleaning.

## Run it locally

Download the repo and open `index.html`. No install and no internet needed.

## About the data

Everything in `FAKE-datasetPII.csv` is fake. I built this for my Security in Artificial Intelligence class.

## Author

**Maxwell Turner**, Computer Science (AI) student at Full Sail University

[LinkedIn](https://www.linkedin.com/in/maxwell-turner-081373342) | [More projects](https://github.com/papaturner)
