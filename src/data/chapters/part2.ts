import type { Chapter } from '../../types/content';
import { ch07 } from './07-cockpit';
import { ch08 } from './08-systemd';
import { ch09 } from './09-users-permissions';
import { disksRaidLvmChapter } from './10-disks-raid-lvm';
import { firewallSelinuxChapter } from './11-firewall-selinux';

export const part2Chapters: Chapter[] = [ch07, ch08, ch09, disksRaidLvmChapter, firewallSelinuxChapter];
