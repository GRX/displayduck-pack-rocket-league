<a id="readme-top"></a>

<div align="center">

[![Contributors][contributors-shield]][contributors-url]
[![Forks][forks-shield]][forks-url]
[![Stargazers][stars-shield]][stars-url]
[![Issues][issues-shield]][issues-url]

</div>


<br />
<div align="center">
  <a href="https://github.com/GRX/displayduck-rocket-league">
    <img src="img/ddrl.png" alt="Rocket League logo" width="200" height="80">
  </a>

  <h3 align="center">DisplayDuck Rocket League Stats Pack</h3>

  <p align="center">
    Live Rocket League match stats for DisplayDuck.
  </p>
</div>

---

## About
This pack provides a live Rocket League stats widget for DisplayDuck. It reads match data and events from Rocket League's local Stats API socket.

<p align="right">(<a href="#readme-top">back to top</a>)</p>


## Getting Started
Install the pack in DisplayDuck and add the `RL: Live Stats` widget.

### Enable the Rocket League Stats API socket

1. Close Rocket League completely.
2. Open Rocket League's `DefaultStatsAPI.ini` file at `<Rocket League install folder>\TAGame\Config\DefaultStatsAPI.ini`.
3. Set `PacketSendRate` to a value greater than `0`, for example:

   ```ini
   [StatsAPI]
   PacketSendRate=15
   Port=49123
   ```

   `PacketSendRate=15` sends 15 updates per second (this to keep the UI fluent). The default socket port is `49123`, which matches this widget's default `Stats Port` setting.
4. Save the file and start Rocket League again.
5. In DisplayDuck, enable the widget's `Allow localhost access` permission. The widget cannot connect to the local socket without this permission.

Changes to `DefaultStatsAPI.ini` only take effect after Rocket League is restarted.

For the complete API configuration and event reference, see the [Rocket League Stats API documentation](https://www.rocketleague.com/developer/stats-api).


<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

## Configurable options
| Setting | Type | Configurable Values | Default Value
|---|---|---|---|
| Auto Focus | `boolean` | `true`<br />`false` | `false`
| Stats Port | `number` | any port number | `49123`
| Show Goal animation | `boolean` | `true`<br />`false` | `true`


<p align="right">(<a href="#readme-top">back to top</a>)</p>


## Screens

The screen below show the colors of the team, custom team with custom colors are also supported.

##### Connecting to Rocket League
![connecting to Rocket League](screens/connect.png)

##### Waiting for a Match to start
![Waiting for a Match to start](screens/matchwait.png)

##### Match UI
![Match UI](screens/match.png)

##### A player scored
![Goal UI](screens/goal.png)

##### A player scored (in other team)
![Goal UI](screens/goal-alt.png)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Contributing

Contributions are what make the open source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

If you have a suggestion that would make this better, please fork the repo and create a pull request. You can also simply open an issue with the tag "enhancement".
Don't forget to give the project a star! Thanks again!

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Contributors:

<a href="https://github.com/GRX/displayduck-rocket-league/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=GRX/displayduck-rocket-league" />
</a>


<p align="right">(<a href="#readme-top">back to top</a>)</p>


[contributors-shield]: https://img.shields.io/github/contributors/GRX/displayduck-rocket-league.svg
[contributors-url]: https://github.com/GRX/displayduck-rocket-league/graphs/contributors
[forks-shield]: https://img.shields.io/github/forks/GRX/displayduck-rocket-league
[forks-url]: https://github.com/GRX/displayduck-rocket-league/network/members
[stars-shield]: https://img.shields.io/github/stars/GRX/displayduck-rocket-league
[stars-url]: https://github.com/othneildrew/Best-README-Template/stargazers
[issues-shield]: https://img.shields.io/github/issues/GRX/displayduck-rocket-league
[issues-url]: https://github.com/GRX/displayduck-rocket-league/issues
