import { FaGithub, FaLinkedin } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";

export const CONTACT = {
  email: "luke.baber1@gmail.com",
  phone: "903-253-7363",
  location: "Tyler, Texas",
  timeZone: "America/Chicago",
};

export const SOCIALS = [
  { label: "GitHub", href: "https://github.com/LukeBaber1836", icon: FaGithub },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/luke-baber-3-100/", icon: FaLinkedin },
  { label: "X", href: "https://x.com/luke_baber1", icon: FaXTwitter },
];

export const siteLinks = [
  { name: "Home", path: "/" },
  { name: "Services", path: "/services" },
  { name: "Work", path: "/work" },
  { name: "Resume", path: "/resume" },
  { name: "Contact", path: "/contact" },
];
