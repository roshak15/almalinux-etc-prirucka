import type { Chapter } from '../../types/content';
import { httpNginxChapter } from './01-http-nginx';
import { ftpSftpChapter } from './02-ftp-sftp';
import { httpsFtpsCaChapter } from './03-https-ftps-ca';
import { dnsmasqChapter } from './04-dnsmasq';
import { smbChapter } from './05-smb';
import { sshChapter } from './06-ssh';

export const part1Chapters: Chapter[] = [
  httpNginxChapter,
  ftpSftpChapter,
  httpsFtpsCaChapter,
  dnsmasqChapter,
  smbChapter,
  sshChapter,
];
